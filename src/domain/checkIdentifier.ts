import { checkCin } from './cin/checkCin';
import { CIN_LENGTH, LLPIN_LENGTH, MAX_LINE_LENGTH, MAX_RAW_LINE_LENGTH } from './data/constants';
import { detectKind } from './detect/detectKind';
import { misplacedBreaks, normalizeBase, stripSeparators } from './input/normalize';
import { classify } from './issues/severity';
import { checkLlpin } from './llpin/checkLlpin';
import type {
  CheckOptions,
  CheckResult,
  CinResult,
  LlpinResult,
  OtherIdentifierResult,
  UnknownResult,
  InputLine,
  Issue,
  Normalized,
  NormalizationChange,
  OtherIdentifierKind,
} from './types';

const NOT_ENCODED = { status: 'notEncoded' } as const;

/** ②–⑤ for one identifier: normalize → detect → validate/decode → classify. */
export function checkLine(line: InputLine, options: CheckOptions): CheckResult {
  const base = {
    id: `${line.lineNumber}:${line.index}`,
    lineNumber: line.lineNumber,
    original: line.raw,
    extractedFrom: line.extractedFrom,
    duplicateOf: null,
  };
  // Status is always derived from issues, never set by hand.
  const finish = <R extends CheckResult>(r: Omit<R, 'status'>): R => ({ ...r, status: classify(r.issues) }) as R;

  const tooLong = (length: number): UnknownResult => {
    const normalized: Normalized = { value: line.raw.slice(0, MAX_LINE_LENGTH), changes: [] };
    return finish<UnknownResult>({ ...base, kind: 'UNKNOWN', normalized, issues: [{ code: 'TOO_LONG', length }] });
  };

  // DoS guard first: nothing below runs on a huge line. Length is otherwise judged AFTER
  // clean-up, so a valid CIN with a lot of padding around it is still accepted.
  if (line.raw.length > MAX_RAW_LINE_LENGTH) return tooLong(line.raw.length);

  const n = normalizeBase(line.raw);
  if (n.value === '') return finish<UnknownResult>({ ...base, kind: 'UNKNOWN', normalized: n, issues: [{ code: 'EMPTY' }] });
  if (n.value.length > MAX_LINE_LENGTH) return tooLong(n.value.length);
  const kind = detectKind(n.value);

  switch (kind) {
    case 'CIN': {
      const normalized = stripSeparators(n);
      const r = checkCin(normalized.value, options.referenceYear);
      const issues = [...r.issues, ...separatorIssues(n, normalized.value, CIN_BOUNDARIES, CIN_LENGTH)];
      return finish<CinResult>({ ...base, kind, normalized, segments: r.segments, decoded: r.decoded, issues });
    }
    case 'LLPIN': {
      const stripped = stripSeparators(n);
      const checked = checkLlpin(stripped.value);
      const r = { ...checked, issues: [...checked.issues, ...separatorIssues(n, stripped.value, [3], LLPIN_LENGTH)] };
      // Valid → canonical AAA-1234. Invalid → keep the user's own separators so "AA-1234"
      // isn't shown as "AA1234". Issue positions count letters/digits only.
      const normalized = r.display ? llpinNormalized(n, r.display) : n;
      return finish<LlpinResult>({
        ...base,
        kind,
        normalized,
        display: r.display,
        issues: r.issues,
        notEncoded: { listing: NOT_ENCODED, state: NOT_ENCODED, year: NOT_ENCODED, companyType: NOT_ENCODED },
      });
    }
    case 'UNKNOWN':
      return finish<UnknownResult>({ ...base, kind, normalized: n, issues: [{ code: 'NOT_AN_IDENTIFIER' }] });
    default:
      return finish<OtherIdentifierResult>({ ...base, kind, normalized: n, issues: [otherIdentifier(kind)] });
  }
}

const otherIdentifier = (kind: OtherIdentifierKind): Issue => ({ code: 'OTHER_IDENTIFIER', kind });

/** Ends of listing, industry, state, year and type: where a CIN is naturally split. */
const CIN_BOUNDARIES = [1, 6, 8, 12, 15];

/** Only judged at the right length: with a character missing, positions mean nothing. */
function separatorIssues(n: Normalized, compactValue: string, boundaries: readonly number[], length: number): Issue[] {
  if (Array.from(compactValue).length !== length) return [];
  const after = misplacedBreaks(n, boundaries, length);
  return after.length > 0 ? [{ code: 'SEPARATOR_MISPLACED', after }] : [];
}

/** Records only the changes that actually happened between "aaa 1234" and "AAA-1234". */
function llpinNormalized(n: Normalized, display: string): Normalized {
  const changes: NormalizationChange[] = [...n.changes];
  const hyphenAt4 = n.value[3] === '-';
  const rest = hyphenAt4 ? n.value.slice(0, 3) + n.value.slice(4) : n.value;
  const otherSeparators = rest.match(/[-./_]/g);
  if (otherSeparators) changes.push({ kind: 'removedSeparators', chars: [...new Set(otherSeparators)] });
  if (!hyphenAt4) changes.push({ kind: 'insertedLlpinHyphen' });
  return { value: display, changes };
}
