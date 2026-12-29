import { skeleton } from '../input/characters';
import type { SegmentLengthHint } from '../types';
import { CIN_SEGMENTS } from './segments';

/**
 * For a CIN of the wrong length, works out WHICH part is too short or too long.
 *
 * It splits the input into runs of letters and digits and lines them up with the six segments
 * (letter, digits, letters, digits, letters, digits). "L1711MH1973PLC019786" →
 * the industry run has 4 digits, not 5.
 * If the runs don't line up, it returns no hints and the message falls back to the total length.
 */
const RUNS = /^([A-Z]+)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/;

export function diagnoseLength(value: string): SegmentLengthHint[] {
  const m = RUNS.exec(skeleton(value));
  if (!m) return [];

  const hints: SegmentLengthHint[] = [];
  CIN_SEGMENTS.forEach((spec, i) => {
    const actual = m[i + 1]?.length ?? 0;
    if (actual !== spec.length) hints.push({ segment: spec.name, actual, expected: spec.length });
  });
  return hints;
}
