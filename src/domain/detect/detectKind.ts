import { skeleton } from '../input/characters';
import { compact } from '../input/normalize';
import type { IdentifierKind } from '../types';

/**
 * Decides what the user most likely meant to paste. Unambiguous exact shapes are checked first.
 * Then come near-misses, so that a CIN with one digit missing is still diagnosed AS A CIN
 * (with a precise error) instead of being written off as "unknown".
 *
 * Works on the homoglyph skeleton, so a Cyrillic "А" still reads as a CIN-shaped input and
 * gets a dedicated HOMOGLYPH error later.
 */

const EXACT: readonly (readonly [IdentifierKind, RegExp])[] = [
  ['CIN', /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/],
  ['LLPIN', /^[A-Z]{3}\d{4}$/],
  ['GSTIN', /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/],
  ['PAN', /^[A-Z]{5}\d{4}[A-Z]$/],
  ['FCRN', /^F\d{5}$/],
  ['DIN', /^\d{8}$/],
];

/** A 21-ish character string with the CIN's letter/digit rhythm, or starting with L/U. */
const looksLikeCin = (s: string): boolean => {
  if (s.length < 15 || s.length > 27) return false;
  if (/^[LU]\d/.test(s)) return true;
  // Same rhythm as a CIN even if the first letter is wrong: letters, digits, letters, digits, letters, digits.
  return s.length >= 18 && s.length <= 24 && /^[A-Z0-9]?\d{3,6}[A-Z]{1,3}\d{3,5}[A-Z]{2,4}\d{4,7}$/.test(s);
};

/** 5–9 characters mixing letters and digits, or something hyphenated like "AA-1234". */
const looksLikeLlpin = (s: string, withSeparators: string): boolean => {
  const mixed = /[A-Z]/.test(s) && /\d/.test(s);
  if (mixed && s.length >= 5 && /^[A-Z0-9]{1,5}-[A-Z0-9]{1,6}$/.test(withSeparators)) return true;
  return s.length >= 5 && s.length <= 9 && /^[A-Z]{1,4}\d{2,6}$/.test(s);
};

export function detectKind(normalizedValue: string): IdentifierKind {
  const sk = skeleton(normalizedValue);
  const c = compact(sk);
  if (c.length === 0) return 'UNKNOWN';

  for (const [kind, re] of EXACT) if (re.test(c)) return kind;

  if (looksLikeCin(c)) return 'CIN';
  if (looksLikeLlpin(c, sk)) return 'LLPIN';
  return 'UNKNOWN';
}

/** Used by the splitter to find identifiers inside "Name, CIN" style rows. */
export function looksLikeIdentifier(token: string): boolean {
  const kind = detectKind(token);
  if (kind === 'UNKNOWN') return false;
  if (kind === 'DIN') return false; // 8-digit numbers are too often dates or phone numbers
  return true;
}
