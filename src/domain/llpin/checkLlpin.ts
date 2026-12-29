import { LLPIN_SEGMENTS } from '../cin/segments';
import { checkAlphabet, checkCharacters } from '../cin/validateStructure';
import { LLPIN_LENGTH } from '../data/constants';
import { chars, skeleton } from '../input/characters';
import type { Issue } from '../types';

export interface LlpinCheck {
  /** "AAA-1234" when the structure is valid, otherwise null. */
  readonly display: string | null;
  readonly issues: readonly Issue[];
}

/**
 * LLPIN = 3 letters + 4 digits. The hyphen is presentation (DOMAIN_RESEARCH.md §8), so
 * `value` arrives separator-free. An LLPIN encodes nothing else: no state, year or type.
 */
export function checkLlpin(value: string): LlpinCheck {
  const cs = chars(value);

  if (cs.length !== LLPIN_LENGTH) {
    const sk = skeleton(value);
    const letters = /^[A-Z]*/.exec(sk)?.[0].length ?? 0;
    const digits = /\d*$/.exec(sk)?.[0].length ?? 0;
    return {
      display: null,
      issues: [{ code: 'LLPIN_LENGTH', actual: cs.length, letters, digits }, ...checkAlphabet(cs)],
    };
  }

  const { issues } = checkCharacters(cs, LLPIN_SEGMENTS);
  if (issues.length > 0) return { display: null, issues };

  const display = `${value.slice(0, 3)}-${value.slice(3)}`;
  return { display, issues: value.endsWith('0000') ? [{ code: 'LLPIN_ALL_ZEROS' }] : [] };
}
