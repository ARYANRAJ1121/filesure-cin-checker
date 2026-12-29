import type { ResultStatus, SegmentName, Severity } from '../../../domain';

/** Colour tokens in one place, so cards, chips and the strip stay consistent. */

/**
 * Parts are all drawn the same, neutral way. Colour is reserved for STATUS, so a valid "PLC" is
 * never shown in the same red as "Not valid" (DESIGN_REVIEW.md H2).
 */
const NEUTRAL_PART = 'bg-slate-50 text-slate-900 ring-slate-300';
export const SEGMENT_TONE: { readonly [K in SegmentName]: string } = {
  listing: NEUTRAL_PART,
  industry: NEUTRAL_PART,
  state: NEUTRAL_PART,
  year: NEUTRAL_PART,
  companyType: NEUTRAL_PART,
  registration: NEUTRAL_PART,
  llpinLetters: NEUTRAL_PART,
  llpinDigits: NEUTRAL_PART,
};

export const FLAG_RING: { readonly [K in Severity]: string } = {
  error: '!bg-rose-50 !text-rose-900 ring-2 !ring-rose-600',
  warning: '!bg-amber-50 !text-amber-900 ring-2 !ring-amber-500',
  info: '',
};

export const STATUS_TONE: {
  readonly [K in ResultStatus]: { readonly badge: string; readonly bar: string; readonly icon: string };
} = {
  valid: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-600/30', bar: 'border-l-emerald-600', icon: 'text-emerald-700' },
  warning: { badge: 'bg-amber-50 text-amber-900 ring-amber-600/40', bar: 'border-l-amber-500', icon: 'text-amber-700' },
  invalid: { badge: 'bg-rose-50 text-rose-800 ring-rose-600/30', bar: 'border-l-rose-600', icon: 'text-rose-700' },
};

export const ISSUE_TONE: { readonly [K in Severity]: string } = {
  error: 'text-rose-800',
  warning: 'text-amber-900',
  info: 'text-slate-700',
};
