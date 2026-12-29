import { CIN_LENGTH } from '../data/constants';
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
  const issues: Issue[] = [...structural.issues];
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
