/** Public API of the validation library. The UI imports from here only. */
import { checkLine } from './checkIdentifier';
import type { CheckOptions, CheckResult } from './types';

export { checkBatch } from './batch/checkBatch';
export { checkLine } from './checkIdentifier';
export { CIN_SEGMENTS, LLPIN_SEGMENTS } from './cin/segments';
export { ROC_CODES, ROC_CODES_REVIEWED } from './data/rocCodes';
export { COMPANY_TYPES } from './data/companyTypes';
export { classify, positionOf, segmentOf, severityOf, SEVERITY } from './issues/severity';
export type * from './types';

/** Convenience for a single identifier (no batch features such as duplicates). */
export const checkIdentifier = (raw: string, options: CheckOptions): CheckResult =>
  checkLine({ lineNumber: 1, index: 0, raw, extractedFrom: null }, options);
