import { COMPANY_TYPES } from '../data/companyTypes';
import { DIGIT_TO_LETTERS } from '../data/confusables';
import { CIN_LENGTH } from '../data/constants';
import { ROC_CODES } from '../data/rocCodes';
import {
  decodeCompanyType,
  decodeIndustry,
  decodeListing,
  decodeRegistration,
  decodeRoc,
  decodeYear,
  type Decoding,
} from '../decode/decoders';
import { chars } from '../input/characters';
import { severityOf } from '../issues/severity';
import { runConsistencyRules } from '../rules/consistencyRules';
import type { CinSegmentName, CinSegments, Decoded, DecodedCin, Issue, SegmentSpec } from '../types';
import { diagnoseLength } from './diagnoseLength';
import { CIN_SEGMENTS, sliceCin } from './segments';
import { checkAlphabet, checkCharacters } from './validateStructure';

export interface CinCheck {
  readonly segments: CinSegments | null;
  readonly decoded: DecodedCin;
  readonly issues: readonly Issue[];
}

const UNREADABLE = { status: 'unreadable' } as const;

const ALL_UNREADABLE: DecodedCin = {
  listing: UNREADABLE,
  industryCode: UNREADABLE,
  roc: UNREADABLE,
  year: UNREADABLE,
  companyType: UNREADABLE,
  registrationNumber: UNREADABLE,
};

/**
 * CIN pipeline: ④a structure → ④b decode → ④c consistency rules.
 * `value` is the normalized, separator-free string.
 */
export function checkCin(value: string, referenceYear: number): CinCheck {
  const cs = chars(value);

  // ④a-1 Wrong length: say which segment is off. Positions can't be trusted, so don't decode.
  if (cs.length !== CIN_LENGTH) {
    return {
      segments: null,
      decoded: ALL_UNREADABLE,
      issues: [{ code: 'CIN_LENGTH', actual: cs.length, hints: diagnoseLength(value) }, ...checkAlphabet(cs)],
    };
  }

  // ④a-2 Every character against its segment's class.
  const structural = checkCharacters(cs, CIN_SEGMENTS);
  const segments = sliceCin(cs);

  // ④b Decode only the segments whose characters are all fine.
  const isClean = (spec: SegmentSpec<CinSegmentName>): boolean => {
    for (let p = spec.start; p < spec.start + spec.length; p++) if (structural.badPositions.has(p)) return false;
    return true;
  };
  const issues: Issue[] = refineSuggestions(structural.issues, segments);
  const decodeIfClean = <T>(name: CinSegmentName, run: (raw: string) => Decoding<T>): Decoded<T> => {
    const spec = CIN_SEGMENTS.find((s) => s.name === name);
    if (!spec || !isClean(spec)) return UNREADABLE;
    const result = run(segments[name]);
    issues.push(...result.issues);
    return result.decoded;
  };

  const decoded: DecodedCin = {
    listing: decodeIfClean('listing', decodeListing),
    industryCode: decodeIfClean('industry', decodeIndustry),
    roc: decodeIfClean('state', decodeRoc),
    year: decodeIfClean('year', (raw) => decodeYear(raw, referenceYear)),
    companyType: decodeIfClean('companyType', decodeCompanyType),
    registrationNumber: decodeIfClean('registration', decodeRegistration),
  };

  // ④c Consistency rules only make sense on a structurally sound CIN.
  if (!issues.some((i) => severityOf(i) === 'error')) issues.push(...runConsistencyRules(decoded));

  return { segments, decoded, issues };
}

/** Segments with a closed vocabulary: a digit-for-letter guess is only useful if it makes a known code. */
const VOCABULARY: Partial<Record<CinSegmentName, (code: string) => boolean>> = {
  listing: (c) => c === 'L' || c === 'U',
  state: (c) => ROC_CODES.has(c),
  companyType: (c) => COMPANY_TYPES.has(c),
};

/**
 * "P1C" → suggest "L" (PLC), not "I" (PIC, which doesn't exist). "117110…" → "L", not "I".
 * If no letter choice gives a known code, no suggestion is made rather than a misleading one.
 */
function refineSuggestions(issues: readonly Issue[], segments: CinSegments): Issue[] {
  const fixes = new Map<number, string | null>();
  for (const spec of CIN_SEGMENTS) {
    const known = VOCABULARY[spec.name];
    if (!known) continue;
    const bad = issues.filter((i) => i.code === 'CHAR_CLASS' && i.segment === spec.name);
    if (bad.length === 0) continue;
    const options = chars(segments[spec.name]).map((c, k) => {
      const issue = bad.find((i) => i.code === 'CHAR_CLASS' && i.position === spec.start + k);
      return issue ? (DIGIT_TO_LETTERS.get(c) ?? []) : [c];
    });
    const match = combinations(options).find(known) ?? null;
    for (const i of bad) {
      if (i.code === 'CHAR_CLASS') fixes.set(i.position, match ? (chars(match)[i.position - spec.start] ?? null) : null);
    }
  }
  return issues.map((i) => (i.code === 'CHAR_CLASS' && fixes.has(i.position) ? { ...i, suggestion: fixes.get(i.position) ?? null } : i));
}

/** Every string built by picking one option per position, in order (at most 2³ here). */
const combinations = (options: readonly (readonly string[])[]): string[] =>
  options.reduce<string[]>((acc, opts) => acc.flatMap((prefix) => opts.map((o) => prefix + o)), ['']);
