/**
 * The Joint Stock Companies Act, 1850 was India's first law providing for the registration of companies
 * (ICSI history of company law; Act text at thc.nic.in). A CIN year is a year of registration
 * with an Indian registrar, so earlier years can't be right. Real early CINs exist, e.g.
 * L99999MH1863PLC000002 (Bombay Burmah Trading Corp., 1863), so the floor is set at 1850 rather
 * than 1857 to avoid rejecting genuine historical companies. See DOMAIN_RESEARCH.md §5.
 */
export const MIN_INCORPORATION_YEAR = 1850;

/** One Person Companies exist only under the Companies Act 2013, from 1 April 2014. */
export const OPC_FIRST_YEAR = 2014;

export const CIN_LENGTH = 21;
export const LLPIN_LENGTH = 7;

/** After clean-up, anything longer than this is reported as TOO_LONG instead of being analysed. */
export const MAX_LINE_LENGTH = 100;

/**
 * Hard cap on the RAW line, checked before any processing (a DoS guard). It is far above
 * MAX_LINE_LENGTH so that a valid CIN padded with lots of spaces or tabs still gets cleaned and accepted.
 */
export const MAX_RAW_LINE_LENGTH = 1_000;

/** Batch cap. The domain could do more; this protects rendering and memory. */
export const DEFAULT_MAX_IDENTIFIERS = 10_000;
