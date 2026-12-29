import type { ResultStatus, SegmentName, Severity } from '../../../domain';

/** Colour tokens in one place, so cards, chips and the strip stay consistent. */

export const SEGMENT_TONE: { readonly [K in SegmentName]: string } = {
  listing: 'bg-violet-50 text-violet-800 ring-violet-200',
  industry: 'bg-sky-50 text-sky-800 ring-sky-200',
  state: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  year: 'bg-amber-50 text-amber-800 ring-amber-200',
  companyType: 'bg-rose-50 text-rose-800 ring-rose-200',
  registration: 'bg-slate-100 text-slate-700 ring-slate-200',
  llpinLetters: 'bg-violet-50 text-violet-800 ring-violet-200',
  llpinDigits: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export const FLAG_RING: { readonly [K in Severity]: string } = {
  error: 'ring-2 ring-rose-500',
  warning: 'ring-2 ring-amber-500',
  info: '',
};

export const STATUS_TONE: {
  readonly [K in ResultStatus]: { readonly badge: string; readonly bar: string; readonly icon: string };
} = {
  valid: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20', bar: 'before:bg-emerald-500', icon: 'text-emerald-600' },
  warning: { badge: 'bg-amber-50 text-amber-900 ring-amber-600/25', bar: 'before:bg-amber-500', icon: 'text-amber-600' },
  invalid: { badge: 'bg-rose-50 text-rose-800 ring-rose-600/20', bar: 'before:bg-rose-500', icon: 'text-rose-600' },
};

export const ISSUE_TONE: { readonly [K in Severity]: string } = {
  error: 'text-rose-700',
  warning: 'text-amber-800',
  info: 'text-slate-600',
};
