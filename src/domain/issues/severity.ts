import type { CinSegmentName, Issue, IssueCode, LlpinSegmentName, ResultStatus, Severity } from '../types';

/**
 * Severity is fixed PER CODE, so a validator can never report a structural error as a
 * mere warning by accident. Adding an IssueCode without a severity is a compile error.
 */
export const SEVERITY: { readonly [K in IssueCode]: Severity } = {
  CIN_LENGTH: 'error',
  CHAR_CLASS: 'error',
  HOMOGLYPH: 'error',
  ILLEGAL_CHARACTER: 'error',
  LISTING_INVALID: 'error',
  YEAR_IN_FUTURE: 'error',
  YEAR_TOO_EARLY: 'error',
  LLPIN_LENGTH: 'error',
  OTHER_IDENTIFIER: 'error',
  NOT_AN_IDENTIFIER: 'error',
  TOO_LONG: 'error',
  EMPTY: 'error',
  ROC_UNRECOGNISED: 'warning',
  TYPE_UNRECOGNISED: 'warning',
  LISTED_TYPE_MISMATCH: 'warning',
  OPC_BEFORE_2014: 'warning',
  REGISTRATION_ALL_ZEROS: 'warning',
  LLPIN_ALL_ZEROS: 'warning',
  SEPARATOR_MISPLACED: 'warning',
  LEGACY_ROC_CODE: 'info',
  DISPUTED_TYPE_CODE: 'info',
  DUPLICATE: 'info',
};

export const severityOf = (issue: Issue): Severity => SEVERITY[issue.code];

/** ⑤ classify: any error → invalid, any warning → warning, else valid. Info never changes status. */
export function classify(issues: readonly Issue[]): ResultStatus {
  const severities = new Set(issues.map(severityOf));
  if (severities.has('error')) return 'invalid';
  if (severities.has('warning')) return 'warning';
  return 'valid';
}

/** Which segment an issue is about, so the UI can highlight it. */
export function segmentOf(issue: Issue): CinSegmentName | LlpinSegmentName | null {
  switch (issue.code) {
    case 'CHAR_CLASS':
      return issue.segment;
    case 'LISTING_INVALID':
    case 'LISTED_TYPE_MISMATCH':
      return 'listing';
    case 'YEAR_IN_FUTURE':
    case 'YEAR_TOO_EARLY':
    case 'OPC_BEFORE_2014':
      return 'year';
    case 'ROC_UNRECOGNISED':
    case 'LEGACY_ROC_CODE':
      return 'state';
    case 'TYPE_UNRECOGNISED':
    case 'DISPUTED_TYPE_CODE':
      return 'companyType';
    case 'REGISTRATION_ALL_ZEROS':
      return 'registration';
    case 'LLPIN_ALL_ZEROS':
      return 'llpinDigits';
    default:
      return null;
  }
}

/** Character positions an issue points at (1-based, on the normalized value). */
export function positionOf(issue: Issue): number | null {
  switch (issue.code) {
    case 'CHAR_CLASS':
    case 'HOMOGLYPH':
    case 'ILLEGAL_CHARACTER':
      return issue.position;
    default:
      return null;
  }
}
