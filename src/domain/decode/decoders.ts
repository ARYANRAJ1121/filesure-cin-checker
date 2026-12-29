import { COMPANY_TYPES } from '../data/companyTypes';
import { MIN_INCORPORATION_YEAR } from '../data/constants';
import { ROC_CONFUSABLES } from '../data/confusables';
import { ROC_CODES } from '../data/rocCodes';
import type { CompanyTypeInfo, Decoded, Issue, ListingStatus, RocInfo } from '../types';

/**
 * Segment decoders: code → meaning. Each one is pure and small, and returns the decoded value
 * plus any issues it found. They run only on segments that passed the character checks.
 */
export interface Decoding<T> {
  readonly decoded: Decoded<T>;
  readonly issues: readonly Issue[];
}

const ok = <T>(raw: string, value: T, issues: readonly Issue[] = []): Decoding<T> => ({
  decoded: { status: 'decoded', raw, value },
  issues,
});

const LISTING: ReadonlyMap<string, ListingStatus> = new Map([
  ['L', 'listed'],
  ['U', 'unlisted'],
]);

export function decodeListing(raw: string): Decoding<ListingStatus> {
  const value = LISTING.get(raw);
  if (value) return ok(raw, value);
  return { decoded: { status: 'unrecognised', raw }, issues: [{ code: 'LISTING_INVALID', found: raw }] };
}

export function decodeRoc(raw: string): Decoding<RocInfo> {
  const info = ROC_CODES.get(raw);
  if (info) {
    const issues: Issue[] =
      info.era === 'legacy'
        ? [{ code: 'LEGACY_ROC_CODE', found: raw, state: info.state, replacedBy: info.replacedBy }]
        : [];
    return ok(raw, info, issues);
  }
  const confusable = ROC_CONFUSABLES.get(raw);
  return {
    decoded: { status: 'unrecognised', raw },
    issues: [
      {
        code: 'ROC_UNRECOGNISED',
        found: raw,
        didYouMean: confusable?.suggest ?? [],
        confusedWith: confusable?.confusedWith ?? null,
      },
    ],
  };
}

export function decodeYear(raw: string, referenceYear: number): Decoding<number> {
  const year = Number.parseInt(raw, 10);
  if (year > referenceYear) return ok(raw, year, [{ code: 'YEAR_IN_FUTURE', year, referenceYear }]);
  if (year < MIN_INCORPORATION_YEAR) {
    return ok(raw, year, [{ code: 'YEAR_TOO_EARLY', year, minYear: MIN_INCORPORATION_YEAR }]);
  }
  return ok(raw, year);
}

export function decodeCompanyType(raw: string): Decoding<CompanyTypeInfo> {
  const info = COMPANY_TYPES.get(raw);
  if (!info) {
    return { decoded: { status: 'unrecognised', raw }, issues: [{ code: 'TYPE_UNRECOGNISED', found: raw }] };
  }
  const issues: Issue[] = info.disputed ? [{ code: 'DISPUTED_TYPE_CODE', found: raw, note: info.disputed }] : [];
  return ok(raw, info, issues);
}

export function decodeRegistration(raw: string): Decoding<string> {
  return ok(raw, raw, /^0+$/.test(raw) ? [{ code: 'REGISTRATION_ALL_ZEROS' }] : []);
}

export const decodeIndustry = (raw: string): Decoding<string> => ok(raw, raw);
