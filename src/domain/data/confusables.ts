/**
 * Codes people commonly type in positions 7–8 that are NOT used in CINs.
 * Usually vehicle-registration or ISO codes. See docs/DOMAIN_RESEARCH.md §4.4.
 */
export interface RocConfusable {
  readonly suggest: readonly string[];
  readonly confusedWith: string;
}

export const ROC_CONFUSABLES: ReadonlyMap<string, RocConfusable> = new Map([
  ['CG', { suggest: ['CT'], confusedWith: "Chhattisgarh's vehicle registration code" }],
  ['UK', { suggest: ['UT', 'UR'], confusedWith: "Uttarakhand's vehicle registration code" }],
  ['UA', { suggest: ['UT', 'UR'], confusedWith: "Uttarakhand's old vehicle registration code" }],
  ['LA', { suggest: ['LH'], confusedWith: "Ladakh's vehicle registration code" }],
  ['OB', { suggest: ['OD', 'OR'], confusedWith: 'an abbreviation of Odisha' }],
  ['TL', { suggest: ['TG', 'TS'], confusedWith: 'an abbreviation of Telangana' }],
  ['DH', { suggest: ['DN', 'DD'], confusedWith: 'an abbreviation of Dadra and Nagar Haveli and Daman and Diu' }],
  ['PO', { suggest: ['PY'], confusedWith: 'an abbreviation of Puducherry' }],
]);

/**
 * Letter↔digit look-alikes. Used ONLY to suggest a fix inside an error message,
 * never to change the user's input (ARCHITECTURE.md P3).
 */
export const LETTER_TO_DIGIT: ReadonlyMap<string, string> = new Map([
  ['O', '0'],
  ['I', '1'],
  ['L', '1'],
  ['Z', '2'],
  ['S', '5'],
  ['G', '6'],
  ['B', '8'],
]);

/**
 * Digit → possible intended letters, most likely first. "1" is "I" or the lower-case "l" (→ L).
 * In segments with a fixed vocabulary (listing, state, company type), the checker picks the
 * candidate that produces a KNOWN code ("P1C" → "PLC"). Otherwise it suggests nothing.
 */
export const DIGIT_TO_LETTERS: ReadonlyMap<string, readonly string[]> = new Map([
  ['0', ['O', 'D']],
  ['1', ['I', 'L']],
  ['2', ['Z']],
  ['4', ['A']],
  ['5', ['S']],
  ['6', ['G']],
  ['7', ['T']],
  ['8', ['B']],
]);
