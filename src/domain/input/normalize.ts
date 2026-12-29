import type { Normalized, NormalizationChange } from '../types';

/**
 * Lossless, meaning-preserving clean-up only (ARCHITECTURE.md P3).
 *
 * Allowed: invisible characters, Unicode width folding (NFKC), surrounding and inner
 * whitespace, ASCII lower→upper case.
 * Never: letter↔digit swaps (O/0, I/1), homoglyph replacement, padding or truncation.
 * Every change is recorded so the UI can tell the user exactly what was cleaned.
 */

// Zero-width space/joiners, word joiner, BOM, soft hyphen, LTR/RTL marks and embeddings.
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u00AD]/g;
const SEPARATORS = /[-./_]/g;

export function normalizeBase(raw: string): Normalized {
  const changes: NormalizationChange[] = [];
  let v = raw;

  const invisible = v.match(INVISIBLE)?.length ?? 0;
  if (invisible > 0) {
    v = v.replace(INVISIBLE, '');
    changes.push({ kind: 'removedInvisible', count: invisible });
  }

  const folded = v.normalize('NFKC');
  if (folded !== v) {
    v = folded;
    changes.push({ kind: 'foldedWidth' });
  }

  const trimmed = v.trim();
  if (trimmed !== v) {
    v = trimmed;
    changes.push({ kind: 'trimmed' });
  }

  // ASCII only: String#toUpperCase would turn 'ß' into 'SS' and change the length.
  const upper = v.replace(/[a-z]/g, (c) => c.toUpperCase());
  if (upper !== v) {
    v = upper;
    changes.push({ kind: 'uppercased' });
  }

  const inner = v.match(/\s/g)?.length ?? 0;
  if (inner > 0) {
    v = v.replace(/\s/g, '');
    changes.push({ kind: 'removedWhitespace', count: inner });
  }

  return { value: v, changes };
}

/** Removes visual separators (L17110-MH-1973-… → L17110MH1973…). Applied once the kind is known. */
export function stripSeparators(n: Normalized): Normalized {
  const found = n.value.match(SEPARATORS);
  if (!found) return n;
  return {
    value: n.value.replace(SEPARATORS, ''),
    changes: [...n.changes, { kind: 'removedSeparators', chars: [...new Set(found)] }],
  };
}

/** The value with separators removed, without recording a change (for shape detection). */
export const compact = (value: string): string => value.replace(SEPARATORS, '');
