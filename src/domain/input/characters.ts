import type { CharClass } from '../types';

export const isLetter = (c: string): boolean => c.length === 1 && c >= 'A' && c <= 'Z';
export const isDigit = (c: string): boolean => c.length === 1 && c >= '0' && c <= '9';

export const matchesClass = (c: string, cls: CharClass): boolean =>
  cls === 'letter' ? isLetter(c) : isDigit(c);

export interface Homoglyph {
  readonly latin: string;
  readonly script: 'Cyrillic' | 'Greek';
}

/**
 * Non-Latin characters that look identical to Latin capitals. They often arrive when people
 * copy from PDFs or Word. NFKC does NOT fold these, so they must be detected explicitly.
 */
const HOMOGLYPHS: ReadonlyMap<string, Homoglyph> = new Map<string, Homoglyph>([
  // Cyrillic capitals and lower-case look-alikes
  ...(
    [
      ['А', 'A'], ['В', 'B'], ['Е', 'E'], ['К', 'K'], ['М', 'M'], ['Н', 'H'], ['О', 'O'],
      ['Р', 'P'], ['С', 'C'], ['Т', 'T'], ['Х', 'X'], ['У', 'Y'], ['І', 'I'], ['Ј', 'J'], ['Ѕ', 'S'],
      ['а', 'A'], ['е', 'E'], ['о', 'O'], ['р', 'P'], ['с', 'C'], ['х', 'X'], ['у', 'Y'], ['і', 'I'],
    ] as const
  ).map(([k, latin]): [string, Homoglyph] => [k, { latin, script: 'Cyrillic' }]),
  // Greek capitals
  ...(
    [
      ['Α', 'A'], ['Β', 'B'], ['Ε', 'E'], ['Ζ', 'Z'], ['Η', 'H'], ['Ι', 'I'], ['Κ', 'K'],
      ['Μ', 'M'], ['Ν', 'N'], ['Ο', 'O'], ['Ρ', 'P'], ['Τ', 'T'], ['Υ', 'Y'], ['Χ', 'X'],
    ] as const
  ).map(([k, latin]): [string, Homoglyph] => [k, { latin, script: 'Greek' }]),
]);

export const homoglyphOf = (c: string): Homoglyph | undefined => HOMOGLYPHS.get(c);

/**
 * Decimal digits from Indian (and Arabic) scripts. NFKC does NOT convert these to ASCII, and
 * converting them ourselves would be a silent change, so they are reported with a suggestion.
 */
const NATIVE_DIGIT_BLOCKS: readonly (readonly [number, string])[] = [
  [0x0660, 'Arabic-Indic'],
  [0x06f0, 'Eastern Arabic-Indic'],
  [0x0966, 'Devanagari'],
  [0x09e6, 'Bengali'],
  [0x0a66, 'Gurmukhi'],
  [0x0ae6, 'Gujarati'],
  [0x0b66, 'Odia'],
  [0x0be6, 'Tamil'],
  [0x0c66, 'Telugu'],
  [0x0ce6, 'Kannada'],
  [0x0d66, 'Malayalam'],
];

export function nativeDigitOf(c: string): { readonly digit: string; readonly script: string } | undefined {
  const cp = c.codePointAt(0);
  if (cp === undefined || c.length > 2) return undefined;
  for (const [zero, script] of NATIVE_DIGIT_BLOCKS) {
    if (cp >= zero && cp <= zero + 9) return { digit: String(cp - zero), script };
  }
  return undefined;
}

/**
 * Maps look-alikes and native-script digits to ASCII for SHAPE DETECTION ONLY (deciding
 * "this looks like a CIN"). The result is never shown or used as the identifier's value.
 */
export const skeleton = (s: string): string =>
  Array.from(s, (c) => homoglyphOf(c)?.latin ?? nativeDigitOf(c)?.digit ?? c).join('');


/** Splits into user-perceived characters (code points), so emoji and surrogates count as one. */
export const chars = (s: string): string[] => Array.from(s);
