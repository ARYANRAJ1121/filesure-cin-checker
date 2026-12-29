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

// Letter/digit class of each of the 21 CIN positions: L 17110 MH 1973 PLC 019786.
const CIN_CLASSES = 'ADDDDDAADDDDAAADDDDDD';
const CIN_SIMILARITY = 15;

/** How many of the 21 characters have the class a CIN needs at that position. */
const cinSimilarity = (s: string): number =>
  Array.from(s).reduce((n, c, i) => {
    const want = CIN_CLASSES[i];
    return n + ((want === 'A' && /[A-Z]/.test(c)) || (want === 'D' && /\d/.test(c)) ? 1 : 0);
  }, 0);

/**
 * A 21-ish character string with the CIN's letter/digit rhythm, or starting with L/U.
 * At exactly 21 characters, 15+ positions of the right class is enough, so "@17110MH…" or a CIN
 * with a letter-filled industry code is still diagnosed as a CIN, character by character.
 */
const looksLikeCin = (s: string): boolean => {
  if (s.length < 15 || s.length > 27) return false;
  if (/^[LU]\d/.test(s)) return true;
  // '"L17110…' or 'L17110…»': a stray character stuck to an otherwise CIN-shaped string.
  const core = s.replace(/^[^A-Z0-9]{1,3}|[^A-Z0-9]{1,3}$/g, '');
  if (core !== s && Array.from(core).length === 21 && /^[LU]\d/.test(core)) return true;
  if (Array.from(s).length === 21 && cinSimilarity(s) >= CIN_SIMILARITY) return true;
  // Same rhythm as a CIN even if the first letter is wrong: letters, digits, letters, digits, letters, digits.
  return s.length >= 18 && s.length <= 24 && /^[A-Z0-9]?\d{3,6}[A-Z]{1,3}\d{3,5}[A-Z]{2,4}\d{4,7}$/.test(s);
};

/**
 * 5–9 characters mixing letters and digits, or something split by ONE hyphen like an LLPIN
 * ("AA-1234", "-1234", "AAB-", "123-4567"). These go to the LLPIN checker so the user is told
 * what's missing, instead of a generic "not an identifier".
 */
const looksLikeLlpin = (s: string, withSeparators: string): boolean => {
  const mixed = /[A-Z]/.test(s) && /\d/.test(s);
  if (mixed && s.length >= 5 && /^[A-Z0-9]{1,5}-[A-Z0-9]{1,6}$/.test(withSeparators)) return true;
  // One half has an LLPIN's exact size (3 before or 4 after the hyphen), so "29-12" stays unknown.
  if (/^([A-Z0-9]{3}-[A-Z0-9]{0,5}|[A-Z0-9]{0,4}-[A-Z0-9]{4})$/.test(withSeparators)) return true;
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
