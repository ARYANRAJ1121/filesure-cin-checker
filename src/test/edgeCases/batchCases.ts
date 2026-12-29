import type { BatchResult, BatchSummary } from '../../domain';
import { EDGE_CASES } from './matrix';

/** Category I (batch) and the timed robustness checks. Shared by the tests and docs/TEST_MATRIX.md. */

export interface BatchCase {
  readonly id: string;
  readonly name: string;
  /** What is pasted, described for the document. */
  readonly inputLabel: string;
  readonly input: () => string;
  readonly expect: Partial<BatchSummary> & { readonly truncated?: BatchResult['truncated'] };
  readonly note?: string;
}

const R = 'L17110MH1973PLC019786';
const U = 'U43222PN2024PTC232824';
const LLP = 'AAB-1234';
const ids = (n: number): string =>
  Array.from({ length: n }, (_, i) => (i % 2 === 0 ? `U72200MH2020PTC${String(100000 + i)}` : `AA${String.fromCharCode(65 + (i % 26))}-${String(1000 + (i % 9000))}`)).join('\n');

/** Every single-line row of the matrix, pasted together: the "one bad entry can't break the batch" test. */
// Lines that are empty after clean-up are skipped as blank in a batch, so they are left out here.
export const SINGLE_LINE_CASES = EDGE_CASES.filter((c) => !/[\r\n\u2028\u2029\u0085]/.test(c.input) && !c.codes.includes('EMPTY'));

export const BATCH_CASES: readonly BatchCase[] = [
  { id: 'I01', name: 'One valid CIN', inputLabel: R, input: () => R, expect: { total: 1, valid: 1, cins: 1 } },
  { id: 'I02', name: 'One valid LLPIN', inputLabel: LLP, input: () => LLP, expect: { total: 1, valid: 1, llpins: 1 } },
  {
    id: 'I03', name: 'Mixed CINs and LLPINs', inputLabel: '3 CINs + 2 LLPINs, interleaved',
    input: () => [R, LLP, U, 'AAC-0001', 'L74899DL1993GOI054155'].join('\n'),
    expect: { total: 5, valid: 5, cins: 3, llpins: 2, other: 0 },
  },
  {
    id: 'I04', name: 'Exact duplicates', inputLabel: 'the same CIN 3 times', input: () => [R, R, R].join('\n'),
    expect: { total: 3, valid: 3, duplicates: 2 }, note: 'Repeats are kept and marked “Same as line 1”, not dropped.',
  },
  {
    id: 'I05', name: 'Duplicates with different casing and spacing', inputLabel: 'R, r (lower case), " L17110-MH-1973-PLC-019786 "',
    input: () => [R, R.toLowerCase(), ' L17110-MH-1973-PLC-019786 '].join('\n'),
    expect: { total: 3, valid: 3, duplicates: 2 }, note: 'Compared after clean-up.',
  },
  {
    id: 'I06', name: 'Empty lines between entries', inputLabel: 'R, blank, LLPIN, blank, U', input: () => [R, '', LLP, '', U].join('\n'),
    expect: { total: 3, valid: 3, blankLinesIgnored: 2 },
  },
  {
    id: 'I07', name: 'Many consecutive empty lines', inputLabel: 'R, 10 blank lines (spaces, tabs, zero-width), U',
    input: () => [R, '', '   ', '\t', '\u200B', '', '', '', '', '', '', U].join('\n'),
    expect: { total: 2, valid: 2, blankLinesIgnored: 10 },
  },
  { id: 'I08', name: 'Blank input', inputLabel: '(empty)', input: () => '', expect: { total: 0, blankLinesIgnored: 0 } },
  {
    id: 'I09', name: 'Only whitespace', inputLabel: 'spaces, tabs and newlines', input: () => '   \n\t\n  \n',
    expect: { total: 0, blankLinesIgnored: 3 },
  },
  { id: 'I10', name: '100 identifiers', inputLabel: '50 CINs + 50 LLPINs', input: () => ids(100), expect: { total: 100, valid: 100, cins: 50, llpins: 50 } },
  {
    id: 'I11', name: '1,000 identifiers', inputLabel: '500 CINs + 500 LLPINs', input: () => ids(1000),
    expect: { total: 1000, cins: 500, llpins: 500, invalid: 0 },
  },
  {
    id: 'I12', name: 'Very large paste (12,000 lines)', inputLabel: '12,000 identifiers', input: () => ids(12_000),
    expect: { total: 10_000, truncated: { kept: 10_000, dropped: 2_000 } },
    note: 'Capped at 10,000 and the user is told how many were left out.',
  },
  {
    id: 'I13', name: 'One invalid among valid', inputLabel: 'R, U, L1711OMH1973PLC019786, LLPIN',
    input: () => [R, U, 'L1711OMH1973PLC019786', LLP].join('\n'), expect: { total: 4, valid: 3, invalid: 1 },
  },
  { id: 'I14', name: 'CRLF line endings (Windows)', inputLabel: 'R␍␊U␍␊LLPIN', input: () => [R, U, LLP].join('\r\n'), expect: { total: 3, valid: 3 } },
  { id: 'I15', name: 'CR line endings (old Mac)', inputLabel: 'R␍U', input: () => [R, U].join('\r'), expect: { total: 2, valid: 2 } },
  {
    id: 'I16', name: 'Mixed CRLF and LF', inputLabel: 'R␍␊U␊LLPIN␍␊', input: () => `${R}\r\n${U}\n${LLP}\r\n`,
    expect: { total: 3, valid: 3, blankLinesIgnored: 0 },
  },
  {
    id: 'I17', name: 'Header row', inputLabel: 'CIN, then R and U', input: () => ['CIN', R, U].join('\n'),
    expect: { total: 2, valid: 2, headerSkipped: true },
  },
  {
    id: 'I18', name: 'Spreadsheet rows (name, CIN)', inputLabel: '"Reliance Industries Ltd, R" and a tab-separated row',
    input: () => [`Reliance Industries Ltd, ${R}`, `Zeltron Services\t${U}`].join('\n'), expect: { total: 2, valid: 2 },
  },
  {
    id: 'I19', name: 'Trailing comma from a CSV column', inputLabel: 'R, then U, — each ending in a comma', input: () => `${R},\n${U},`,
    expect: { total: 2, valid: 2 }, note: 'Regression: both were invalid (22 characters).',
  },
  {
    id: 'I20', name: 'A CIN broken across two lines', inputLabel: 'L17110MH1973 ↵ PLC019786', input: () => 'L17110MH1973\nPLC019786',
    expect: { total: 2, invalid: 2, valid: 0 }, note: 'Two lines, two results. Nothing is merged behind the user’s back.',
  },
  {
    id: 'I21', name: 'Every single-line matrix case in one paste', inputLabel: `all ${SINGLE_LINE_CASES.length} single-line cases from A–H and J`,
    input: () => [R, ...SINGLE_LINE_CASES.map((c) => c.input)].join('\n'),
    expect: {}, note: 'Each line must produce the same result as when checked alone. One bad line affects nothing else.',
  },
];

export interface RobustnessCase {
  readonly id: string;
  readonly name: string;
  readonly size: string;
  readonly input: () => string;
  readonly budgetMs: number;
}

/** Inputs aimed at slow paths (regular expressions, splitting, Unicode handling). */
export const ROBUSTNESS_CASES: readonly RobustnessCase[] = [
  { id: 'J20', name: 'One 2 MB line', size: '2,000,000 chars', input: () => 'A1'.repeat(1_000_000), budgetMs: 1000 },
  { id: 'J21', name: '999 hyphens (just under the raw cap)', size: '999 chars', input: () => '-'.repeat(999), budgetMs: 200 },
  { id: 'J22', name: 'Separators then a letter (backtracking bait)', size: '10,000 lines × 999 chars', input: () => `${'-'.repeat(998)}x\n`.repeat(10_000), budgetMs: 4000 },
  { id: 'J23', name: 'Thousands of commas in a row', size: '10,000 lines × 999 chars', input: () => `${'a,'.repeat(499)}a\n`.repeat(10_000), budgetMs: 4000 },
  { id: 'J28', name: 'Alternating letter and hyphen', size: '10,000 lines × 999 chars', input: () => `${'a-'.repeat(499)}a\n`.repeat(10_000), budgetMs: 4000 },
  { id: 'J24', name: 'Near-CIN rhythm repeated', size: '10,000 lines', input: () => 'L1711OMH1973PLC01978\n'.repeat(10_000), budgetMs: 3000 },
  { id: 'J25', name: 'Zero-width characters everywhere', size: '10,000 lines', input: () => `${Array.from(R).join('\u200B')}\n`.repeat(10_000), budgetMs: 3000 },
  { id: 'J26', name: '100,000 blank lines', size: '100,000 lines', input: () => '\n'.repeat(100_000), budgetMs: 2000 },
  { id: 'J27', name: 'Random Unicode soup', size: '10,000 lines × 30 code points', input: () => unicodeSoup(10_000, 30), budgetMs: 3000 },
];

/** Deterministic "random" code points from all planes, lone surrogates included. */
function unicodeSoup(lines: number, width: number): string {
  let seed = 42;
  const next = () => (seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648);
  const out: string[] = [];
  for (let l = 0; l < lines; l++) {
    let s = '';
    for (let i = 0; i < width; i++) {
      const cp = next() % 0x30000;
      s += cp >= 0xd800 && cp <= 0xdfff ? String.fromCharCode(cp) : String.fromCodePoint(cp);
    }
    out.push(s.replace(/[\r\n\u2028\u2029\u0085]/g, ' '));
  }
  return out.join('\n');
}
