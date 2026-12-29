import type { Break, Normalized, NormalizationChange } from '../types';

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
const BREAK_CHAR = new Set(['-', '.', '/', '_']);
// One pair of matching quotes around the whole value, as spreadsheets and CSV exports add.
const QUOTED = /^(["'\u201C\u2018`])(.*)(["'\u201D\u2019`])$/su;
const QUOTE_PAIRS = new Set(['""', "''", '\u201C\u201D', '\u2018\u2019', '``', '\u201D\u201D', '\u2019\u2019']);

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

  const quoted = QUOTED.exec(v);
  if (quoted && QUOTE_PAIRS.has(`${quoted[1] ?? ''}${quoted[3] ?? ''}`)) {
    v = (quoted[2] ?? '').trim();
    changes.push({ kind: 'removedQuotes' });
  }

  // ASCII only: String#toUpperCase would turn 'ß' into 'SS' and change the length.
  const upper = v.replace(/[a-z]/g, (c) => c.toUpperCase());
  if (upper !== v) {
    v = upper;
    changes.push({ kind: 'uppercased' });
  }

  // Breaks only matter for something identifier-sized; skip the work on long junk lines.
  const breaks = v.length <= 200 ? findBreaks(v) : [];

  const inner = v.match(/\s/g)?.length ?? 0;
  if (inner > 0) {
    v = v.replace(/\s/g, '');
    changes.push({ kind: 'removedWhitespace', count: inner });
  }

  return { value: v, changes, breaks };
}

/** Runs of whitespace/separators, each placed by the number of letters/digits before it. */
function findBreaks(v: string): Break[] {
  // One pass, counted in code points (not UTF-16 units), so it stays linear on "a-a-a-…".
  const breaks: Break[] = [];
  let kept = 0;
  let run = '';
  for (const c of v) {
    if (BREAK_CHAR.has(c) || /^\s$/u.test(c)) {
      run += c;
    } else {
      if (run !== '') breaks.push({ after: kept, chars: run });
      run = '';
      kept++;
    }
  }
  if (run !== '') breaks.push({ after: kept, chars: run });
  return breaks;
}

/**
 * Separators in odd places ("AAB--1234", "L171-10MH…") are harmless to remove but can mean a
 * number was split or copied badly, so they are flagged as a warning. Breaks are fine at the
 * ends, and at a segment boundary when they hold at most one non-space separator.
 */
export function misplacedBreaks(n: Normalized, boundaries: readonly number[], length: number): number[] {
  return (n.breaks ?? [])
    .filter((b) => {
      if (b.after === 0 || b.after >= length) return false;
      const visible = b.chars.replace(/\s/gu, '');
      return !boundaries.includes(b.after) || visible.length > 1;
    })
    .map((b) => b.after);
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
