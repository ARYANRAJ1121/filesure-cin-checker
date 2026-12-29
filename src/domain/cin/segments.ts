import type { CinSegmentName, CinSegments, LlpinSegmentName, SegmentSpec } from '../types';

/** The CIN layout as data. Validation is a generic loop over this table (ARCHITECTURE.md P7). */
export const CIN_SEGMENTS = [
  { name: 'listing', start: 1, length: 1, charClass: 'letter' },
  { name: 'industry', start: 2, length: 5, charClass: 'digit' },
  { name: 'state', start: 7, length: 2, charClass: 'letter' },
  { name: 'year', start: 9, length: 4, charClass: 'digit' },
  { name: 'companyType', start: 13, length: 3, charClass: 'letter' },
  { name: 'registration', start: 16, length: 6, charClass: 'digit' },
] as const satisfies readonly SegmentSpec<CinSegmentName>[];

export const LLPIN_SEGMENTS = [
  { name: 'llpinLetters', start: 1, length: 3, charClass: 'letter' },
  { name: 'llpinDigits', start: 4, length: 4, charClass: 'digit' },
] as const satisfies readonly SegmentSpec<LlpinSegmentName>[];

export function segmentAt<N extends CinSegmentName | LlpinSegmentName>(
  specs: readonly SegmentSpec<N>[],
  position: number,
): SegmentSpec<N> | undefined {
  return specs.find((s) => position >= s.start && position < s.start + s.length);
}

/** Slices a 21-character CIN into its six parts. The caller guarantees the length. */
export function sliceCin(chars: readonly string[]): CinSegments {
  const part = (spec: SegmentSpec<CinSegmentName>): string =>
    chars.slice(spec.start - 1, spec.start - 1 + spec.length).join('');
  const [listing, industry, state, year, companyType, registration] = CIN_SEGMENTS.map(part);
  return {
    listing: listing ?? '',
    industry: industry ?? '',
    state: state ?? '',
    year: year ?? '',
    companyType: companyType ?? '',
    registration: registration ?? '',
  };
}
