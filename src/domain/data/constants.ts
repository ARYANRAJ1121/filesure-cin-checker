/** Joint Stock Companies Act, 1850: the start of Indian company registration (assumption, DOMAIN_RESEARCH §5). */
export const MIN_INCORPORATION_YEAR = 1850;

/** One Person Companies exist only under the Companies Act 2013, from 1 April 2014. */
export const OPC_FIRST_YEAR = 2014;

export const CIN_LENGTH = 21;
export const LLPIN_LENGTH = 7;

/** Lines longer than this are reported as TOO_LONG instead of being analysed. */
export const MAX_LINE_LENGTH = 100;

/** Batch cap. The domain could do more; this protects rendering and memory. */
export const DEFAULT_MAX_IDENTIFIERS = 10_000;
