import type { CharClass, Issue, IssueCode, IssueOf } from '../domain';
import { OTHER_KIND_EXPLAINED, SEGMENT_LABEL } from './labels';

/** What the user reads for one issue: what's wrong, plus (when we can tell) how to fix it. */
export interface Message {
  readonly title: string;
  readonly fix: string | null;
}

/** Shows control characters, lone surrogates and the like as U+XXXX instead of an invisible glyph. */
export const printable = (c: string): string =>
  /^[\p{L}\p{N}\p{P}\p{S}]$/u.test(c) ? c : `U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;

const classWord = (c: CharClass) => (c === 'digit' ? 'a digit' : 'a letter');
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (xs: readonly string[]) =>
  xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1] ?? ''}`;

/**
 * One formatter per issue code. The mapped type makes this EXHAUSTIVE: adding an IssueCode to
 * the domain without a message here is a compile error, not a blank line in the UI.
 */
type Formatters = { readonly [K in IssueCode]: (issue: IssueOf<K>) => Message };

const FORMATTERS: Formatters = {
  CIN_LENGTH: ({ actual, hints }) => {
    const title = `Has ${plural(actual, 'character')}. A CIN has 21.`;
    if (hints.length === 0) return { title, fix: 'Check for a missing or extra character.' };
    const parts = hints.map(
      (h) => `the ${SEGMENT_LABEL[h.segment]} has ${h.actual} ${h.actual === 1 ? 'character' : 'characters'} but needs ${h.expected}`,
    );
    return { title, fix: `It looks like ${list(parts)}.` };
  },

  CHAR_CLASS: ({ position, segment, expected, found, suggestion }) => ({
    title: `Character ${position} is “${found}”, but the ${SEGMENT_LABEL[segment]} needs ${classWord(expected)} here.`,
    fix: suggestion ? `Did you mean “${suggestion}”?` : null,
  }),

  HOMOGLYPH: ({ position, found, looksLike, script }) => ({
    title: `Character ${position} is a ${script} “${found}”. It looks like the English “${looksLike}” but isn’t.`,
    fix: 'This often happens when copying from a PDF. Retype this character.',
  }),

  ILLEGAL_CHARACTER: ({ position, found, suggestion, script }) =>
    script
      ? {
          title: `Character ${position} is “${found}”, a ${script} digit. Only the digits 0–9 are allowed.`,
          fix: suggestion ? `Type it as “${suggestion}”.` : 'Retype this character.',
        }
      : {
          title: `Character ${position} is “${printable(found)}”. Only letters and digits are allowed.`,
          fix: 'Remove or replace this character.',
        },

  LISTING_INVALID: ({ found }) => ({
    title: `Starts with “${found}”. A CIN starts with L (listed) or U (unlisted).`,
    fix: null,
  }),

  YEAR_IN_FUTURE: ({ year, referenceYear }) => ({
    title: `The year ${year} is in the future (it’s ${referenceYear}).`,
    fix: 'Check characters 9–12, the year of incorporation.',
  }),

  YEAR_TOO_EARLY: ({ year, minYear }) => ({
    title: `The year ${year} is before Indian company registration began (${minYear}).`,
    fix: 'Check characters 9–12, the year of incorporation.',
  }),

  LLPIN_LENGTH: ({ actual, letters, digits }) => ({
    title: `Has ${plural(letters, 'letter')} and ${plural(digits, 'digit')} (${plural(actual, 'character')}). An LLPIN is 3 letters and 4 digits, like AAA-1234.`,
    fix: null,
  }),

  OTHER_IDENTIFIER: ({ kind }) => ({
    title: `This looks like ${OTHER_KIND_EXPLAINED[kind]}, not a CIN or LLPIN.`,
    fix: kind === 'GSTIN' || kind === 'PAN' ? 'The company’s CIN is on its certificate of incorporation or letterhead.' : null,
  }),

  NOT_AN_IDENTIFIER: () => ({
    title: 'This doesn’t look like a CIN or an LLPIN.',
    fix: 'A CIN looks like L17110MH1973PLC019786. An LLPIN looks like AAA-1234.',
  }),

  EMPTY: () => ({
    title: 'Nothing to check: this line is empty or has only invisible characters.',
    fix: null,
  }),

  SEPARATOR_MISPLACED: ({ after }) => ({
    title: `Has an extra or misplaced separator (after character ${list(after.map(String))}).`,
    fix: 'We ignored it, but check that the number was copied in full and in the right order.',
  }),

  TOO_LONG: ({ length }) => ({
    title: `This line has ${length.toLocaleString('en-IN')} characters, too long to be an identifier.`,
    fix: 'Put one CIN or LLPIN on each line.',
  }),

  ROC_UNRECOGNISED: ({ found, didYouMean, confusedWith }) => ({
    title: confusedWith
      ? `“${found}” is ${confusedWith}, which isn’t used in CINs.`
      : `“${found}” isn’t a state code we recognise. The rest of the format is correct.`,
    fix: didYouMean.length > 0 ? `Did you mean ${list(didYouMean)}?` : 'Check characters 7–8 for a typo.',
  }),

  TYPE_UNRECOGNISED: ({ found }) => ({
    title: `“${found}” isn’t a company type we recognise. The rest of the format is correct.`,
    fix: 'Check characters 13–15. Common types are PTC (private) and PLC (public).',
  }),

  LISTED_TYPE_MISMATCH: ({ typeLabel, typeCode }) => ({
    title: `Marked as listed (L), but a ${typeLabel.toLowerCase()} (${typeCode}) can’t normally have listed shares.`,
    fix: 'Check the first character. Most companies of this type start with U.',
  }),

  OPC_BEFORE_2014: ({ year }) => ({
    title: `One Person Companies exist only from April 2014, but this says ${year}.`,
    fix: 'Possible if an older company converted to an OPC. Otherwise check the year.',
  }),

  REGISTRATION_ALL_ZEROS: () => ({
    title: 'The registration number is 000000, which is unusual.',
    fix: 'Check the last 6 digits.',
  }),

  LLPIN_ALL_ZEROS: () => ({
    title: 'The number part is 0000, which is unusual.',
    fix: 'Check the last 4 digits.',
  }),

  LEGACY_ROC_CODE: ({ found, state, replacedBy }) => ({
    title: `“${found}” is the older code for ${state}. Newer CINs use ${list(replacedBy)}. Both are valid codes.`,
    fix: null,
  }),

  DISPUTED_TYPE_CODE: ({ found, note }) => ({
    title: `${found}: ${note}`,
    fix: null,
  }),

  DUPLICATE: ({ firstLine }) => ({
    title: `Same as line ${firstLine}.`,
    fix: null,
  }),
};

export function formatIssue(issue: Issue): Message {
  // The cast is safe: FORMATTERS[K] accepts exactly IssueOf<K>, and issue.code is K.
  const format = FORMATTERS[issue.code] as (i: Issue) => Message;
  return format(issue);
}
