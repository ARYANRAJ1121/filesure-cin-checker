import type { IdentifierKind, Issue, IssueCode, ResultStatus } from '../../domain';

/**
 * QA edge-case matrix (Phase 4). One row = one input checked on its own.
 *
 * Expectations are written from DOMAIN_RESEARCH.md and the rules of the format, NOT copied
 * from the implementation's output. The ROC and company-type rows use the independent tables
 * below, so a typo in the app's data tables fails a test instead of being repeated in it.
 *
 * docs/TEST_MATRIX.md is generated from this file (npm run test:matrix) and a test fails if
 * the document is out of date.
 */

export const REFERENCE_YEAR = 2026;

export type Category = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'J';

export const CATEGORY_TITLE: Record<Category | 'I', string> = {
  A: 'CIN length, whitespace and invisible characters',
  B: 'CIN listing status (character 1)',
  C: 'CIN industry code (characters 2–6)',
  D: 'State / ROC code (characters 7–8)',
  E: 'Year of incorporation (characters 9–12)',
  F: 'Company type (characters 13–15)',
  G: 'Registration number (characters 16–21)',
  H: 'LLPIN',
  I: 'Batch processing',
  J: 'Security and robustness',
};

export interface EdgeCase {
  readonly id: string;
  readonly category: Category;
  readonly name: string;
  readonly input: string;
  readonly kind: IdentifierKind;
  readonly status: ResultStatus;
  /**
   * Decoded fields as "listing · state · year · type". Unrecognised codes end in "?",
   * unreadable segments are "–", and "—" means nothing is decoded.
   */
  readonly fields: string;
  /** Exactly these issue codes (each listed once), in any order. */
  readonly codes: readonly IssueCode[];
  /** At least one issue must contain these properties (e.g. the exact position and suggestion). */
  readonly detail?: Partial<Issue> & { readonly code: IssueCode };
  readonly note?: string;
}

type Row = Omit<EdgeCase, 'category' | 'codes' | 'fields'> & {
  readonly codes?: readonly IssueCode[];
  readonly fields?: string;
};
const rows = (category: Category, list: readonly Row[]): EdgeCase[] =>
  list.map((r) => ({ fields: '—', codes: [], ...r, category }));

const RELIANCE = 'L17110MH1973PLC019786';
const RELIANCE_FIELDS = 'L · MH Maharashtra · 1973 · PLC';
const cin = (fields: string) => fields;

// ── A. Length, whitespace, invisible characters ──────────────────────
const A = rows('A', [
  { id: 'A01', name: 'Empty string', input: '', kind: 'UNKNOWN', status: 'invalid', codes: ['EMPTY'] },
  { id: 'A02', name: 'One character', input: 'L', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  {
    id: 'A03', name: '20 characters (last digit missing)', input: 'L17110MH1973PLC01978', kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH'], detail: { code: 'CIN_LENGTH', actual: 20 },
    note: 'No decoded fields: with a character missing, positions can’t be trusted.',
  },
  {
    id: 'A04', name: '22 characters (extra digit)', input: 'L17110MH1973PLC0197860', kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH'], detail: { code: 'CIN_LENGTH', actual: 22 },
  },
  {
    id: 'A05', name: 'Extremely long line (1,050 chars)', input: RELIANCE.repeat(50), kind: 'UNKNOWN', status: 'invalid',
    codes: ['TOO_LONG'], detail: { code: 'TOO_LONG', length: 1050 },
    note: 'Rejected before any processing (raw cap 1,000).',
  },
  {
    id: 'A06', name: 'Long after clean-up (102 chars)', input: 'A1'.repeat(51), kind: 'UNKNOWN', status: 'invalid',
    codes: ['TOO_LONG'], detail: { code: 'TOO_LONG', length: 102 },
  },
  { id: 'A07', name: 'Leading and trailing spaces', input: `   ${RELIANCE}   `, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'A08', name: '600 spaces of padding', input: `${' '.repeat(300)}${RELIANCE}${' '.repeat(300)}`, kind: 'CIN', status: 'valid',
    fields: RELIANCE_FIELDS, note: 'Regression: was TOO_LONG because length was judged before trimming.',
  },
  { id: 'A09', name: 'Spaces between segments', input: 'L 17110 MH 1973 PLC 019786', kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'A10', name: 'Space inside a segment', input: 'L171 10MH1973PLC019786', kind: 'CIN', status: 'warning', fields: RELIANCE_FIELDS,
    codes: ['SEPARATOR_MISPLACED'], detail: { code: 'SEPARATOR_MISPLACED', after: [4] },
    note: 'Still decoded, but flagged: a break inside a segment can mean a badly copied number.',
  },
  { id: 'A11', name: 'Tab between segments', input: 'L17110\tMH1973PLC019786', kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'A12', name: 'Newline inside (single check)', input: 'L17110\nMH1973PLC019786', kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS,
    note: 'In a pasted list a newline starts a new line instead (see I20).',
  },
  { id: 'A13', name: 'Non-breaking spaces around', input: `\u00A0${RELIANCE}\u00A0`, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'A14', name: 'Em space and ideographic space', input: 'L17110\u2003MH1973\u3000PLC019786', kind: 'CIN', status: 'valid',
    fields: RELIANCE_FIELDS,
  },
  {
    id: 'A15', name: 'Zero-width space inside a segment', input: 'L1711\u200B0MH1973PLC019786', kind: 'CIN', status: 'valid',
    fields: RELIANCE_FIELDS, note: 'Invisible characters are removed (and reported), not treated as separators.',
  },
  {
    id: 'A16', name: 'Zero-width joiner and LTR mark', input: 'L17110MH\u200D1973\u200EPLC019786', kind: 'CIN', status: 'valid',
    fields: RELIANCE_FIELDS,
  },
  { id: 'A17', name: 'Byte order mark at start', input: `\uFEFF${RELIANCE}`, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  { id: 'A18', name: 'Only invisible characters', input: '\u200B\uFEFF\u200B', kind: 'UNKNOWN', status: 'invalid', codes: ['EMPTY'] },
  {
    id: 'A19', name: 'Full-width characters', input: 'Ｌ１７１１０ＭＨ１９７３ＰＬＣ０１９７８６', kind: 'CIN', status: 'valid',
    fields: RELIANCE_FIELDS, note: 'Unicode NFKC folds full-width to ASCII. Reported to the user.',
  },
  { id: 'A20', name: 'Trailing full stop from a sentence', input: `${RELIANCE}.`, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'A21', name: 'Wrapped in double quotes (CSV)', input: `"${RELIANCE}"`, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS,
    note: 'Regression: was “not an identifier”.',
  },
  { id: 'A22', name: 'Wrapped in curly quotes', input: `\u201C${RELIANCE}\u201D`, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'A23', name: 'One unmatched quote', input: `"${RELIANCE}`, kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH', 'ILLEGAL_CHARACTER'], detail: { code: 'ILLEGAL_CHARACTER', position: 1, found: '"' },
    note: 'Only a matching pair is removed. A lone quote is the user’s to fix.',
  },
]);

// ── B. Listing status ────────────────────────────────────────────────
const B = rows('B', [
  { id: 'B01', name: 'L (listed)', input: RELIANCE, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  { id: 'B02', name: 'U (unlisted)', input: 'U43222PN2024PTC232824', kind: 'CIN', status: 'valid', fields: cin('U · PN Maharashtra · 2024 · PTC') },
  { id: 'B03', name: 'Lower-case l', input: RELIANCE.toLowerCase(), kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  { id: 'B04', name: 'Lower-case u', input: 'u43222pn2024ptc232824', kind: 'CIN', status: 'valid', fields: cin('U · PN Maharashtra · 2024 · PTC') },
  {
    id: 'B05', name: 'Unsupported letter A', input: 'A17110MH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: 'A? · MH Maharashtra · 1973 · PLC', codes: ['LISTING_INVALID'],
  },
  {
    id: 'B06', name: 'Unsupported letter X', input: 'X17110MH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: 'X? · MH Maharashtra · 1973 · PLC', codes: ['LISTING_INVALID'],
  },
  {
    id: 'B07', name: 'Digit 1 (typed for l)', input: '117110MH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: '– · MH Maharashtra · 1973 · PLC', codes: ['CHAR_CLASS'],
    detail: { code: 'CHAR_CLASS', position: 1, suggestion: 'L' },
    note: 'Regression: suggested “I”, which is not a listing code.',
  },
  {
    id: 'B08', name: 'Digit 0', input: '017110MH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: '– · MH Maharashtra · 1973 · PLC', codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 1, suggestion: null },
    note: 'No suggestion: neither O nor D is a listing code.',
  },
  {
    id: 'B09', name: 'Special character @', input: '@17110MH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: '– · MH Maharashtra · 1973 · PLC', codes: ['ILLEGAL_CHARACTER'], detail: { code: 'ILLEGAL_CHARACTER', position: 1 },
    note: 'Regression: was “not an identifier”. Now recognised by its CIN shape.',
  },
  {
    id: 'B10', name: 'Listing letter missing', input: '17110MH1973PLC019786', kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH'], detail: { code: 'CIN_LENGTH', actual: 20 },
  },
]);

// ── C. Industry code ─────────────────────────────────────────────────
const C = rows('C', [
  { id: 'C01', name: 'Five digits', input: RELIANCE, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'C02', name: 'Four digits', input: 'L1711MH1973PLC019786', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'],
    detail: { code: 'CIN_LENGTH', actual: 20, hints: [{ segment: 'industry', actual: 4, expected: 5 }] },
  },
  {
    id: 'C03', name: 'Six digits', input: 'L171100MH1973PLC019786', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'],
    detail: { code: 'CIN_LENGTH', actual: 22, hints: [{ segment: 'industry', actual: 6, expected: 5 }] },
  },
  {
    id: 'C04', name: 'All letters', input: 'LABCDEMH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: RELIANCE_FIELDS, codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 2, segment: 'industry', expected: 'digit' },
    note: 'Regression: was “not an identifier”.',
  },
  {
    id: 'C05', name: 'Mixed letters and digits', input: 'L17A10MH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: RELIANCE_FIELDS, codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 4, suggestion: null },
  },
  {
    id: 'C06', name: 'Letter O for zero', input: 'L1711OMH1973PLC019786', kind: 'CIN', status: 'invalid',
    fields: RELIANCE_FIELDS, codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 6, found: 'O', suggestion: '0' },
  },
  {
    id: 'C07', name: 'Old placeholder code 99999 (real, 1863)', input: 'L99999MH1863PLC000002', kind: 'CIN', status: 'valid',
    fields: 'L · MH Maharashtra · 1863 · PLC', note: 'Bombay Burmah Trading Corp. Industry codes are never checked against a NIC table.',
  },
  {
    id: 'C08', name: '00000', input: 'U00000MH2020PTC123456', kind: 'CIN', status: 'valid', fields: 'U · MH Maharashtra · 2020 · PTC',
    note: 'Format is valid. CINs use NIC 1987/1998/2004/2008 codes, so no list can rule a code out.',
  },
]);

// ── D. State / ROC codes ─────────────────────────────────────────────
/** From DOMAIN_RESEARCH.md §4, typed in independently of src/domain/data/rocCodes.ts. */
export const EXPECTED_ROC_STATES: Readonly<Record<string, string>> = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
  CH: 'Chandigarh', CT: 'Chhattisgarh', DD: 'Daman and Diu', DN: 'Dadra and Nagar Haveli', DL: 'Delhi', DC: 'Delhi',
  GA: 'Goa', GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana', JH: 'Jharkhand', JK: 'Jammu and Kashmir',
  KA: 'Karnataka', KL: 'Kerala', LD: 'Lakshadweep', LH: 'Ladakh', MH: 'Maharashtra', MR: 'Maharashtra',
  ME: 'Maharashtra', PN: 'Maharashtra', ML: 'Meghalaya', MN: 'Manipur', MP: 'Madhya Pradesh', MZ: 'Mizoram',
  NL: 'Nagaland', OR: 'Odisha', OD: 'Odisha', PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan', SK: 'Sikkim',
  TN: 'Tamil Nadu', TZ: 'Tamil Nadu', TG: 'Telangana', TS: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh',
  UW: 'Uttar Pradesh', UR: 'Uttarakhand', UT: 'Uttarakhand', WB: 'West Bengal', WR: 'West Bengal',
};
const LEGACY_ROC = new Set(['OR', 'UR']);

const D_EVERY_CODE: EdgeCase[] = Object.entries(EXPECTED_ROC_STATES).map(([code, state], i) => ({
  id: `D${String(i + 1).padStart(2, '0')}`,
  category: 'D',
  name: `${code}: ${state}${LEGACY_ROC.has(code) ? ' (older code)' : ''}`,
  input: `U72200${code}2020PTC123456`,
  kind: 'CIN',
  status: 'valid',
  fields: `U · ${code} ${state} · 2020 · PTC`,
  codes: LEGACY_ROC.has(code) ? ['LEGACY_ROC_CODE'] : [],
}));

const D = [
  ...D_EVERY_CODE,
  ...rows('D', [
    {
      id: 'D48', name: 'Unknown code XY', input: 'U72200XY2020PTC123456', kind: 'CIN', status: 'warning',
      fields: 'U · XY? · 2020 · PTC', codes: ['ROC_UNRECOGNISED'],
      note: 'Unknown ≠ invalid: MCA adds ROC codes (5 new in 2026), so this is a warning.',
    },
    {
      id: 'D49', name: 'CG (vehicle code, CIN uses CT)', input: 'U72200CG2020PTC123456', kind: 'CIN', status: 'warning',
      fields: 'U · CG? · 2020 · PTC', codes: ['ROC_UNRECOGNISED'], detail: { code: 'ROC_UNRECOGNISED', found: 'CG' },
    },
    {
      id: 'D50', name: 'UK (vehicle code, CIN uses UT/UR)', input: 'U72200UK2020PTC123456', kind: 'CIN', status: 'warning',
      fields: 'U · UK? · 2020 · PTC', codes: ['ROC_UNRECOGNISED'],
    },
    {
      id: 'D51', name: 'LA (Ladakh is LH)', input: 'U72200LA2020PTC123456', kind: 'CIN', status: 'warning',
      fields: 'U · LA? · 2020 · PTC', codes: ['ROC_UNRECOGNISED'],
    },
    { id: 'D52', name: 'Lower-case mh', input: 'U72200mh2020PTC123456', kind: 'CIN', status: 'valid', fields: 'U · MH Maharashtra · 2020 · PTC' },
    {
      id: 'D53', name: 'Digits 12', input: 'U72200122020PTC123456', kind: 'CIN', status: 'invalid', fields: 'U · – · 2020 · PTC',
      codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 7, suggestion: null },
      note: 'No guess: no letter pair from 1/2 is a known code.',
    },
    {
      id: 'D54', name: 'Zero for O in OD', input: 'U722000D2020PTC123456', kind: 'CIN', status: 'invalid', fields: 'U · – · 2020 · PTC',
      codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 7, found: '0', suggestion: 'O' },
    },
    {
      id: 'D55', name: '5 for S in TS', input: 'U72200T52020PTC123456', kind: 'CIN', status: 'invalid', fields: 'U · – · 2020 · PTC',
      codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 8, found: '5', suggestion: 'S' },
    },
    {
      id: 'D56', name: '2026 code with an old year (re-issued CIN)', input: 'U72200DC1995PTC123456', kind: 'CIN', status: 'valid',
      fields: 'U · DC Delhi · 1995 · PTC', note: 'A CIN re-issued after an ROC change keeps the original year.',
    },
  ]),
];

// ── E. Year ──────────────────────────────────────────────────────────
const E = rows('E', [
  { id: 'E01', name: 'Normal year', input: RELIANCE, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'E02', name: 'Letter in year', input: 'L17110MH19A3PLC019786', kind: 'CIN', status: 'invalid', fields: 'L · MH Maharashtra · – · PLC',
    codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 11, segment: 'year' },
  },
  {
    id: 'E03', name: 'Three-digit year', input: 'L17110MH973PLC019786', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'],
    detail: { code: 'CIN_LENGTH', hints: [{ segment: 'year', actual: 3, expected: 4 }] },
  },
  {
    id: 'E04', name: 'Five-digit year', input: 'L17110MH19735PLC019786', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'],
    detail: { code: 'CIN_LENGTH', hints: [{ segment: 'year', actual: 5, expected: 4 }] },
  },
  {
    id: 'E05', name: 'Year 0000', input: 'L17110MH0000PLC019786', kind: 'CIN', status: 'invalid', fields: 'L · MH Maharashtra · 0 · PLC',
    codes: ['YEAR_TOO_EARLY'],
  },
  {
    id: 'E06', name: 'Next year (2027)', input: 'U72200MH2027PTC123456', kind: 'CIN', status: 'invalid', fields: 'U · MH Maharashtra · 2027 · PTC',
    codes: ['YEAR_IN_FUTURE'], detail: { code: 'YEAR_IN_FUTURE', year: 2027, referenceYear: 2026 },
  },
  { id: 'E07', name: 'This year (2026)', input: 'U72200MH2026PTC123456', kind: 'CIN', status: 'valid', fields: 'U · MH Maharashtra · 2026 · PTC' },
  {
    id: 'E08', name: 'Year 9999', input: 'U72200MH9999PTC123456', kind: 'CIN', status: 'invalid', fields: 'U · MH Maharashtra · 9999 · PTC',
    codes: ['YEAR_IN_FUTURE'],
  },
  {
    id: 'E09', name: '1849 (before the first registration law)', input: 'L17110MH1849PLC019786', kind: 'CIN', status: 'invalid',
    fields: 'L · MH Maharashtra · 1849 · PLC', codes: ['YEAR_TOO_EARLY'],
    note: 'Joint Stock Companies Act 1850 was the first Indian registration law (ICSI). See report.',
  },
  {
    id: 'E10', name: '1850 (boundary)', input: 'L17110MH1850PLC019786', kind: 'CIN', status: 'valid',
    fields: 'L · MH Maharashtra · 1850 · PLC',
  },
  {
    id: 'E11', name: '1863 (real: Bombay Burmah)', input: 'L99999MH1863PLC000002', kind: 'CIN', status: 'valid',
    fields: 'L · MH Maharashtra · 1863 · PLC', note: 'Proves old years must not be rejected.',
  },
  {
    id: 'E12', name: 'OPC in 2013 (before OPCs existed)', input: 'U72200MH2013OPC123456', kind: 'CIN', status: 'warning',
    fields: 'U · MH Maharashtra · 2013 · OPC', codes: ['OPC_BEFORE_2014'],
    note: 'Warning, not error: the rule is from the 2013 Act’s start date, not a format rule.',
  },
  { id: 'E13', name: 'OPC in 2014 (boundary)', input: 'U72200MH2014OPC123456', kind: 'CIN', status: 'valid', fields: 'U · MH Maharashtra · 2014 · OPC' },
  {
    id: 'E14', name: 'Pune code with a 1973 year (re-issued CIN)', input: 'U17110PN1973PTC019786', kind: 'CIN', status: 'valid',
    fields: 'U · PN Maharashtra · 1973 · PTC', note: 'ROC Pune is newer than 1973, but re-issued CINs keep their year.',
  },
]);

// ── F. Company type ──────────────────────────────────────────────────
/** From DOMAIN_RESEARCH.md §6, typed in independently. true = can be a listed company. */
export const EXPECTED_TYPES: Readonly<Record<string, boolean>> = {
  PLC: true, PTC: false, OPC: false, GOI: true, SGC: true, NPL: false,
  FTC: false, FLC: true, GAP: true, GAT: false, ULL: true, ULT: false,
};

const F_EVERY_TYPE: EdgeCase[] = Object.entries(EXPECTED_TYPES).flatMap(([type, canBeListed], i) =>
  (['U', 'L'] as const).map((listing, j): EdgeCase => {
    const mismatch = listing === 'L' && !canBeListed;
    const codes: IssueCode[] = [
      ...(type === 'FLC' ? (['DISPUTED_TYPE_CODE'] as const) : []),
      ...(mismatch ? (['LISTED_TYPE_MISMATCH'] as const) : []),
    ];
    return {
      id: `F${String(i * 2 + j + 1).padStart(2, '0')}`,
      category: 'F',
      name: `${type}, ${listing === 'L' ? 'listed' : 'unlisted'}`,
      input: `${listing}72200MH2020${type}123456`,
      kind: 'CIN',
      status: mismatch ? 'warning' : 'valid',
      fields: `${listing} · MH Maharashtra · 2020 · ${type}`,
      codes,
      ...(mismatch ? { note: 'This type can’t be listed, so L is suspicious (warning).' } : {}),
    };
  }),
);

const F = [
  ...F_EVERY_TYPE,
  ...rows('F', [
    {
      id: 'F25', name: 'Unknown letters ABC', input: 'U72200MH2020ABC123456', kind: 'CIN', status: 'warning',
      fields: 'U · MH Maharashtra · 2020 · ABC?', codes: ['TYPE_UNRECOGNISED'],
      note: 'Well-formed but unknown: warning, never “invalid”.',
    },
    {
      id: 'F26', name: 'Digits 123', input: 'U72200MH2020123123456', kind: 'CIN', status: 'invalid',
      fields: 'U · MH Maharashtra · 2020 · –', codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 13, suggestion: null },
    },
    {
      id: 'F27', name: 'P1C (1 typed for L)', input: 'L17110MH1973P1C019786', kind: 'CIN', status: 'invalid',
      fields: 'L · MH Maharashtra · 1973 · –', codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 14, suggestion: 'L' },
      note: 'Regression: suggested “I” (PIC isn’t a type).',
    },
    {
      id: 'F28', name: '0PC (zero typed for O)', input: 'U72200MH20200PC123456', kind: 'CIN', status: 'invalid',
      fields: 'U · MH Maharashtra · 2020 · –', codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 13, suggestion: 'O' },
    },
    { id: 'F29', name: 'Lower-case ptc', input: 'u72200mh2020ptc123456', kind: 'CIN', status: 'valid', fields: 'U · MH Maharashtra · 2020 · PTC' },
    {
      id: 'F30', name: 'Government company (real: ONGC)', input: 'L74899DL1993GOI054155', kind: 'CIN', status: 'valid',
      fields: 'L · DL Delhi · 1993 · GOI',
    },
    {
      id: 'F31', name: 'Government company in a UT (real)', input: 'U05004LD1987GOI004937', kind: 'CIN', status: 'valid',
      fields: 'U · LD Lakshadweep · 1987 · GOI',
    },
  ]),
];

// ── G. Registration number ───────────────────────────────────────────
const G = rows('G', [
  { id: 'G01', name: 'Six digits', input: RELIANCE, kind: 'CIN', status: 'valid', fields: RELIANCE_FIELDS },
  {
    id: 'G02', name: 'Five digits', input: 'L17110MH1973PLC01978', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'],
    detail: { code: 'CIN_LENGTH', hints: [{ segment: 'registration', actual: 5, expected: 6 }] },
  },
  {
    id: 'G03', name: 'Seven digits', input: 'L17110MH1973PLC0197861', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'],
    detail: { code: 'CIN_LENGTH', hints: [{ segment: 'registration', actual: 7, expected: 6 }] },
  },
  {
    id: 'G04', name: 'All letters', input: 'L17110MH1973PLCABCDEF', kind: 'CIN', status: 'invalid', fields: RELIANCE_FIELDS,
    codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 16, segment: 'registration' },
  },
  {
    id: 'G05', name: 'Letter O for zero', input: 'L17110MH1973PLCO19786', kind: 'CIN', status: 'invalid', fields: RELIANCE_FIELDS,
    codes: ['CHAR_CLASS'], detail: { code: 'CHAR_CLASS', position: 16, suggestion: '0' },
  },
  {
    id: 'G06', name: 'All zeros', input: 'U72200MH2020PTC000000', kind: 'CIN', status: 'warning', fields: 'U · MH Maharashtra · 2020 · PTC',
    codes: ['REGISTRATION_ALL_ZEROS'],
  },
  { id: 'G07', name: '000001', input: 'U72200MH2020PTC000001', kind: 'CIN', status: 'valid', fields: 'U · MH Maharashtra · 2020 · PTC' },
  {
    id: 'G08', name: 'Special character #', input: 'L17110MH1973PLC0197#6', kind: 'CIN', status: 'invalid', fields: RELIANCE_FIELDS,
    codes: ['ILLEGAL_CHARACTER'], detail: { code: 'ILLEGAL_CHARACTER', position: 20, found: '#' },
  },
]);

// ── H. LLPIN ─────────────────────────────────────────────────────────
const llp = (display: string) => `LLP ${display}`;
const H = rows('H', [
  { id: 'H01', name: 'Correct format', input: 'AAB-1234', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234') },
  { id: 'H02', name: 'Without hyphen', input: 'AAB1234', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234') },
  { id: 'H03', name: 'Lower case', input: 'aab-1234', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234') },
  { id: 'H04', name: 'Leading and trailing spaces', input: '  AAB-1234\t', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234') },
  { id: 'H05', name: 'Space instead of hyphen', input: 'AAB 1234', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234') },
  {
    id: 'H06', name: 'Three digits', input: 'AAB-123', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'],
    detail: { code: 'LLPIN_LENGTH', letters: 3, digits: 3 },
  },
  {
    id: 'H07', name: 'Five digits', input: 'AAB-12345', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'],
    detail: { code: 'LLPIN_LENGTH', letters: 3, digits: 5 },
  },
  {
    id: 'H08', name: 'Two letters', input: 'AA-1234', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'],
    detail: { code: 'LLPIN_LENGTH', letters: 2, digits: 4 },
  },
  {
    id: 'H09', name: 'Letters missing', input: '-1234', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'],
    detail: { code: 'LLPIN_LENGTH', letters: 0, digits: 4 }, note: 'Regression: was “not an identifier”.',
  },
  {
    id: 'H10', name: 'Digits missing', input: 'AAB-', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'],
    detail: { code: 'LLPIN_LENGTH', letters: 3, digits: 0 }, note: 'Regression: was “not an identifier”.',
  },
  {
    id: 'H11', name: 'Underscore as separator', input: 'AAB_1234', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234'),
    note: 'At the right place, any one separator is presentation. The change is reported.',
  },
  { id: 'H12', name: 'Full stop as separator', input: 'AAB.1234', kind: 'LLPIN', status: 'valid', fields: llp('AAB-1234') },
  {
    id: 'H13', name: 'Double hyphen', input: 'AAB--1234', kind: 'LLPIN', status: 'warning', fields: llp('AAB-1234'),
    codes: ['SEPARATOR_MISPLACED'], note: 'Regression: was silently valid.',
  },
  {
    id: 'H14', name: 'Hyphens between every letter', input: 'A-A-B-1234', kind: 'LLPIN', status: 'warning', fields: llp('AAB-1234'),
    codes: ['SEPARATOR_MISPLACED'], detail: { code: 'SEPARATOR_MISPLACED', after: [1, 2] },
  },
  {
    id: 'H15', name: 'Hyphen in the wrong place', input: 'AA-B1234', kind: 'LLPIN', status: 'warning', fields: llp('AAB-1234'),
    codes: ['SEPARATOR_MISPLACED'], detail: { code: 'SEPARATOR_MISPLACED', after: [2] },
  },
  {
    id: 'H16', name: 'All digits, hyphenated', input: '123-4567', kind: 'LLPIN', status: 'invalid', codes: ['CHAR_CLASS'],
    detail: { code: 'CHAR_CLASS', position: 1, segment: 'llpinLetters' },
  },
  {
    id: 'H17', name: 'All digits, no hyphen', input: '1234567', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'],
    note: 'Seven bare digits could be anything (a phone number), so not guessed to be an LLPIN.',
  },
  {
    id: 'H18', name: 'All letters, hyphenated', input: 'ABC-DEFG', kind: 'LLPIN', status: 'invalid', codes: ['CHAR_CLASS'],
    detail: { code: 'CHAR_CLASS', position: 4, segment: 'llpinDigits' },
  },
  { id: 'H19', name: 'All letters, no hyphen', input: 'AABCDEF', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  {
    id: 'H20', name: 'Cyrillic look-alikes', input: '\u0410\u0410\u0412-1234', kind: 'LLPIN', status: 'invalid', codes: ['HOMOGLYPH'],
    detail: { code: 'HOMOGLYPH', position: 1, looksLike: 'A', script: 'Cyrillic' },
    note: 'Looks exactly like AAB-1234. Never silently converted.',
  },
  {
    id: 'H21', name: 'Greek look-alikes', input: '\u0391\u0391\u0392-1234', kind: 'LLPIN', status: 'invalid', codes: ['HOMOGLYPH'],
    detail: { code: 'HOMOGLYPH', script: 'Greek' },
  },
  {
    id: 'H22', name: 'Letter O for zero', input: 'AAB-123O', kind: 'LLPIN', status: 'invalid', codes: ['CHAR_CLASS'],
    detail: { code: 'CHAR_CLASS', position: 7, suggestion: '0' },
  },
  {
    id: 'H23', name: 'Digit in the letters', input: 'A1B-1234', kind: 'LLPIN', status: 'invalid', codes: ['CHAR_CLASS'],
    detail: { code: 'CHAR_CLASS', position: 2, segment: 'llpinLetters', suggestion: 'I' },
  },
  { id: 'H24', name: '0000', input: 'AAB-0000', kind: 'LLPIN', status: 'warning', fields: llp('AAB-0000'), codes: ['LLPIN_ALL_ZEROS'] },
]);

// ── J. Security and robustness (single inputs) ───────────────────────
const J = rows('J', [
  { id: 'J01', name: 'Script tag', input: '<script>alert(1)</script>', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  {
    id: 'J02', name: 'Image with onerror', input: '<img src=x onerror=alert(1)>', kind: 'UNKNOWN', status: 'invalid',
    codes: ['NOT_AN_IDENTIFIER'], note: 'Rendered as text by React. The page test checks no element is created.',
  },
  {
    id: 'J03', name: 'HTML inside a CIN', input: 'L17110MH<b>1973PLC019786', kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH', 'ILLEGAL_CHARACTER'],
  },
  {
    id: 'J04', name: 'Spreadsheet formula', input: '=HYPERLINK("http://x","CIN")', kind: 'UNKNOWN', status: 'invalid',
    codes: ['NOT_AN_IDENTIFIER'], note: 'CSV export prefixes such cells with \' (tested in the export tests).',
  },
  { id: 'J05', name: 'SQL injection text', input: "'; DROP TABLE companies; --", kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  { id: 'J06', name: 'Lone surrogate', input: '\uD800', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  {
    id: 'J07', name: 'Lone surrogate inside a CIN', input: 'L17110MH\uD8001973PLC019786', kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH', 'ILLEGAL_CHARACTER'], detail: { code: 'ILLEGAL_CHARACTER', position: 9 },
  },
  {
    id: 'J08', name: 'Emoji in place of a digit', input: 'L17110MH1973PLC01978\u{1F600}', kind: 'CIN', status: 'invalid',
    fields: RELIANCE_FIELDS, codes: ['ILLEGAL_CHARACTER'], detail: { code: 'ILLEGAL_CHARACTER', position: 21 },
    note: 'The emoji counts as ONE character (code points, not UTF-16 units).',
  },
  {
    id: 'J09', name: 'Combining accent', input: `${RELIANCE}\u0301`, kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH', 'ILLEGAL_CHARACTER'],
  },
  {
    id: 'J10', name: 'Null character', input: 'L17110MH1973PLC0197\u000086', kind: 'CIN', status: 'invalid',
    codes: ['CIN_LENGTH', 'ILLEGAL_CHARACTER'], detail: { code: 'ILLEGAL_CHARACTER', position: 20 },
  },
  {
    id: 'J11', name: 'Right-to-left override (Trojan Source)', input: 'L17110MH1973PLC\u202E019786', kind: 'CIN', status: 'valid',
    fields: RELIANCE_FIELDS, note: 'Removed and reported, so the displayed order can’t be faked.',
  },
  {
    id: 'J12', name: 'Devanagari digits', input: 'L\u0967\u096D\u0967\u0967\u0966MH1973PLC019786', kind: 'CIN', status: 'invalid',
    codes: ['ILLEGAL_CHARACTER'], fields: 'L · MH Maharashtra · 1973 · PLC',
    detail: { code: 'ILLEGAL_CHARACTER', position: 2, suggestion: '1', script: 'Devanagari' },
    note: 'Regression: was “not an identifier”. Suggests the ASCII digit; never converts silently.',
  },
  { id: 'J13', name: 'GSTIN pasted by mistake', input: '27AAACR5055K1Z7', kind: 'GSTIN', status: 'invalid', codes: ['OTHER_IDENTIFIER'] },
  { id: 'J14', name: 'PAN pasted by mistake', input: 'AAACR5055K', kind: 'PAN', status: 'invalid', codes: ['OTHER_IDENTIFIER'] },
]);

export const EDGE_CASES: readonly EdgeCase[] = [...A, ...B, ...C, ...D, ...E, ...F, ...G, ...H, ...J];
