import { looksLikeIdentifier } from '../detect/detectKind';
import { MAX_LINE_LENGTH } from '../data/constants';
import type { InputLine } from '../types';
import { normalizeBase } from './normalize';

/**
 * ① Text → one InputLine per identifier.
 *
 * - One identifier per line is the normal case, and the whole line is kept as `raw`.
 * - "A, B" / tab / semicolon / pipe separated: split when ≥ 2 parts look like identifiers.
 * - "Reliance Industries, L17110…" or "L17110… Reliance": the identifier is pulled out and
 *   `extractedFrom` remembers the full line, so nothing is hidden from the user.
 * - A first line like "CIN" or "Company name, CIN" is treated as a header and skipped.
 */
export interface SplitResult {
  readonly lines: readonly InputLine[];
  readonly blankLinesIgnored: number;
  readonly headerSkipped: boolean;
}

const FIELD_SEPARATORS = /[,;\t|]/;
const HEADER_WORDS = /\b(cin|llpin|company|name|identifier|number|id)\b/i;

const isBlank = (line: string): boolean => normalizeBase(line).value.replace(/[-./_]/g, '') === '';
const looksLikeId = (token: string): boolean => looksLikeIdentifier(normalizeBase(token).value);

function candidatesIn(line: string): { tokens: string[]; extracted: boolean } {
  if (line.length > MAX_LINE_LENGTH) return { tokens: [line], extracted: false };
  if (looksLikeId(line)) return { tokens: [line], extracted: false };

  const fields = line.split(FIELD_SEPARATORS).map((t) => t.trim()).filter((t) => t !== '');
  const idFields = fields.filter(looksLikeId);
  if (idFields.length >= 1 && fields.length > 1) {
    return { tokens: idFields, extracted: idFields.length !== fields.length };
  }

  // "L17110MH1973PLC019786 Reliance Industries": look for an identifier among the words.
  const words = line.trim().split(/\s+/);
  if (words.length > 1) {
    const idWords = words.filter(looksLikeId);
    if (idWords.length >= 1) return { tokens: idWords, extracted: idWords.length !== words.length };
  }

  return { tokens: [line], extracted: false };
}

export function splitInput(text: string): SplitResult {
  const rawLines = text.split(/\r\n|\r|\n/);
  const lines: InputLine[] = [];
  let blankLinesIgnored = 0;
  let headerSkipped = false;
  let seenContent = false;

  rawLines.forEach((line, i) => {
    if (isBlank(line)) {
      // Trailing newline at the very end isn't a "blank line" the user cares about.
      if (i < rawLines.length - 1 || line !== '') blankLinesIgnored++;
      return;
    }

    const { tokens, extracted } = candidatesIn(line);
    const isFirstContent = !seenContent;
    seenContent = true;

    if (isFirstContent && !tokens.some(looksLikeId) && HEADER_WORDS.test(line) && line.length <= 60) {
      headerSkipped = true;
      return;
    }

    tokens.forEach((raw, index) => {
      lines.push({ lineNumber: i + 1, index, raw, extractedFrom: extracted || tokens.length > 1 ? line : null });
    });
  });

  return { lines, blankLinesIgnored, headerSkipped };
}
