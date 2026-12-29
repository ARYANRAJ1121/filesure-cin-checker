import { DIGIT_TO_LETTERS, LETTER_TO_DIGIT } from '../data/confusables';
import { homoglyphOf, isDigit, isLetter, matchesClass, nativeDigitOf } from '../input/characters';
import type { Issue, SegmentName, SegmentSpec } from '../types';
import { segmentAt } from './segments';

/**
 * Character-level checks shared by CIN and LLPIN: one generic loop over a segment table.
 * Returns the issues and the set of 1-based positions that are broken.
 */
export function checkCharacters<N extends SegmentName>(
  chars: readonly string[],
  specs: readonly SegmentSpec<N>[],
): { issues: Issue[]; badPositions: ReadonlySet<number> } {
  const issues: Issue[] = [];
  const bad = new Set<number>();

  chars.forEach((found, i) => {
    const position = i + 1;
    const issue = checkOne(found, position, specs);
    if (issue) {
      issues.push(issue);
      bad.add(position);
    }
  });

  return { issues, badPositions: bad };
}

function checkOne<N extends SegmentName>(
  found: string,
  position: number,
  specs: readonly SegmentSpec<N>[],
): Issue | null {
  const glyph = homoglyphOf(found);
  if (glyph) {
    return { code: 'HOMOGLYPH', position, found, looksLike: glyph.latin, script: glyph.script };
  }
  const spec = segmentAt(specs, position);
  if (!isLetter(found) && !isDigit(found)) {
    const native = nativeDigitOf(found);
    const digitWanted = native !== undefined && (!spec || spec.charClass === 'digit');
    return {
      code: 'ILLEGAL_CHARACTER',
      position,
      found,
      suggestion: digitWanted ? native.digit : null,
      script: native?.script ?? null,
    };
  }
  if (!spec || matchesClass(found, spec.charClass)) return null;

  // First guess only. checkCin refines letter suggestions against known codes (P1C → PLC).
  const suggestion =
    spec.charClass === 'digit' ? (LETTER_TO_DIGIT.get(found) ?? null) : (DIGIT_TO_LETTERS.get(found)?.[0] ?? null);
  return {
    code: 'CHAR_CLASS',
    position,
    segment: spec.name,
    expected: spec.charClass,
    found,
    suggestion,
  };
}

/**
 * Only illegal characters and homoglyphs, with no segment expectations.
 * Used when the length is wrong and positions can't be mapped to segments.
 */
export const checkAlphabet = (chars: readonly string[]): Issue[] =>
  checkCharacters<SegmentName>(chars, []).issues;
