import { checkCin } from './cin/checkCin';
import { MAX_LINE_LENGTH } from './data/constants';
import { detectKind } from './detect/detectKind';
import { normalizeBase, stripSeparators } from './input/normalize';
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

  if (line.raw.length > MAX_LINE_LENGTH) {
    const normalized: Normalized = { value: line.raw.slice(0, MAX_LINE_LENGTH), changes: [] };
    return finish<UnknownResult>({ ...base, kind: 'UNKNOWN', normalized, issues: [{ code: 'TOO_LONG', length: line.raw.length }] });
  }

  const n = normalizeBase(line.raw);
  const kind = detectKind(n.value);

  switch (kind) {
    case 'CIN': {
      const normalized = stripSeparators(n);
      const r = checkCin(normalized.value, options.referenceYear);
      return finish<CinResult>({ ...base, kind, normalized, segments: r.segments, decoded: r.decoded, issues: r.issues });
    }
    case 'LLPIN': {
      const stripped = stripSeparators(n);
      const r = checkLlpin(stripped.value);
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
