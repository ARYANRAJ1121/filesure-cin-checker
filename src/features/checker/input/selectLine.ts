/** The checker's textarea. A fixed id so a result card can point back into the input. */
export const INPUT_ID = 'identifiers-input';

/** [start, end) of a 1-based line in the text, counting \r\n, \r and \n alike (as the splitter does). */
export function lineRange(text: string, lineNumber: number): readonly [number, number] | null {
  if (lineNumber < 1) return null;
  const breaks = /\r\n|\r|\n/g;
  let start = 0;
  for (let line = 1; line < lineNumber; line++) {
    const m = breaks.exec(text);
    if (!m) return null;
    start = m.index + m[0].length;
  }
  const next = breaks.exec(text);
  return [start, next ? next.index : text.length];
}

/** Selects a line in the input so the user can fix it in place ("Line 9" on a result card). */
export function selectLine(lineNumber: number): void {
  const input = document.getElementById(INPUT_ID);
  if (!(input instanceof HTMLTextAreaElement)) return;
  const range = lineRange(input.value, lineNumber);
  if (!range) return;
  input.focus();
  input.setSelectionRange(range[0], range[1]);
  const lineHeight = Number.parseFloat(getComputedStyle(input).lineHeight) || 24;
  input.scrollTop = Math.max(0, (lineNumber - 1) * lineHeight - input.clientHeight / 3);
}
