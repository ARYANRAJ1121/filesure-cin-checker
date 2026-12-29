import type { IdentifierKind, NormalizationChange, ResultStatus, SegmentName } from '../domain';

/** All user-facing wording lives in messages/. The domain never produces English. */

export const SEGMENT_LABEL: { readonly [K in SegmentName]: string } = {
  listing: 'listing status',
  industry: 'industry code',
  state: 'state code',
  year: 'year',
  companyType: 'company type',
  registration: 'registration number',
  llpinLetters: 'letter part',
  llpinDigits: 'number part',
};

/** Short names for the segment strip under each CIN. */
export const SEGMENT_SHORT: { readonly [K in SegmentName]: string } = {
  listing: 'Listing',
  industry: 'Industry',
  state: 'State',
  year: 'Year',
  companyType: 'Type',
  registration: 'Reg. no.',
  llpinLetters: 'Letters',
  llpinDigits: 'Number',
};

export const STATUS_LABEL: { readonly [K in ResultStatus]: string } = {
  valid: 'Valid format',
  warning: 'Valid format, check',
  invalid: 'Not valid',
};

export const KIND_LABEL: { readonly [K in IdentifierKind]: string } = {
  CIN: 'Company (CIN)',
  LLPIN: 'LLP (LLPIN)',
  FCRN: 'Foreign company number',
  GSTIN: 'GSTIN',
  PAN: 'PAN',
  DIN: 'DIN',
  UNKNOWN: 'Unrecognised',
};

export const OTHER_KIND_EXPLAINED = {
  FCRN: 'a Foreign Company Registration Number (FCRN), given to foreign companies with a place of business in India',
  GSTIN: 'a GSTIN (GST registration number)',
  PAN: 'a PAN (income-tax Permanent Account Number)',
  DIN: 'a DIN (Director Identification Number)',
} as const;

export function describeChange(c: NormalizationChange): string {
  switch (c.kind) {
    case 'removedInvisible':
      return `removed ${c.count === 1 ? 'an invisible character' : `${c.count} invisible characters`}`;
    case 'foldedWidth':
      return 'converted wide characters to normal ones';
    case 'trimmed':
      return 'removed surrounding spaces';
    case 'removedQuotes':
      return 'removed the quotation marks';
    case 'uppercased':
      return 'changed to capital letters';
    case 'removedWhitespace':
      return `removed ${c.count === 1 ? 'a space' : `${c.count} spaces`}`;
    case 'removedSeparators':
      return `removed ${c.chars.map((ch) => `"${ch}"`).join(' and ')}`;
    case 'insertedLlpinHyphen':
      return 'added the hyphen (AAA-1234)';
  }
}

export function describeChanges(changes: readonly NormalizationChange[]): string | null {
  if (changes.length === 0) return null;
  const text = changes.map(describeChange).join(', ');
  return `We ${text}.`;
}

/** Wording guard: this tool checks FORMAT only (DOMAIN_RESEARCH.md §10). */
export const SCOPE_NOTE =
  'Checks the format only. It doesn’t confirm that the company exists, is active, or that this is its current number.';
