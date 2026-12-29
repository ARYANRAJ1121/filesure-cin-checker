import type { IdentifierKind, IssueCode, ResultStatus } from '../../domain';

/**
 * Every test case from docs/DOMAIN_RESEARCH.md §13, as data.
 * The research document is the spec, and these fixtures prove the code matches it.
 * Assertions are on issue CODES, never on English text.
 */
export interface ResearchCase {
  readonly input: string;
  readonly kind: IdentifierKind;
  readonly status: ResultStatus;
  /** Issue codes that MUST be present. */
  readonly codes?: readonly IssueCode[];
  /** Spot-checks on decoded values. */
  readonly expect?: {
    readonly state?: string;
    readonly roc?: string | null;
    readonly year?: number;
    readonly typeCode?: string;
    readonly listing?: 'listed' | 'unlisted';
    readonly normalized?: string;
  };
  readonly note?: string;
}

/** §13.1 Real CINs observed in public records. */
export const REAL_CINS: readonly ResearchCase[] = [
  { input: 'L17110MH1973PLC019786', kind: 'CIN', status: 'valid', expect: { state: 'Maharashtra', year: 1973, typeCode: 'PLC', listing: 'listed' }, note: 'Reliance: NIC 17110 must not be rejected' },
  { input: 'L85110KA1981PLC013115', kind: 'CIN', status: 'valid', expect: { state: 'Karnataka', year: 1981, listing: 'listed' }, note: 'Infosys' },
  { input: 'L72200TG1991PLC013134', kind: 'CIN', status: 'valid', expect: { state: 'Telangana' } },
  { input: 'U72100TS2025PTC203753', kind: 'CIN', status: 'valid', expect: { state: 'Telangana', listing: 'unlisted' } },
  { input: 'U27203OR1972SGC000570', kind: 'CIN', status: 'valid', codes: ['LEGACY_ROC_CODE'], expect: { state: 'Odisha', typeCode: 'SGC' } },
  { input: 'U70200OD2025PTC050940', kind: 'CIN', status: 'valid', expect: { state: 'Odisha' } },
  { input: 'U75132UR2002SGC026813', kind: 'CIN', status: 'valid', codes: ['LEGACY_ROC_CODE'], expect: { state: 'Uttarakhand' } },
  { input: 'U46209UT2024PTC017373', kind: 'CIN', status: 'valid', expect: { state: 'Uttarakhand' } },
  { input: 'U74999LH2017PTC009832', kind: 'CIN', status: 'valid', expect: { state: 'Ladakh', year: 2017 }, note: 'LH predates the UT: re-issued CIN, no error' },
  { input: 'U02692CT2006PTC018553', kind: 'CIN', status: 'valid', expect: { state: 'Chhattisgarh' } },
  { input: 'U05004LD1987GOI004937', kind: 'CIN', status: 'valid', expect: { state: 'Lakshadweep', typeCode: 'GOI' } },
  { input: 'U43222PN2024PTC232824', kind: 'CIN', status: 'valid', expect: { state: 'Maharashtra', roc: 'ROC Pune' }, note: 'listed on filesure.in' },
  { input: 'U62013TZ2024PTC030481', kind: 'CIN', status: 'valid', expect: { state: 'Tamil Nadu', roc: 'ROC Coimbatore' } },
  { input: 'U55101MR2026PTC474700', kind: 'CIN', status: 'valid', expect: { roc: 'ROC Mumbai-II' } },
  { input: 'U62090WR2026PTC292761', kind: 'CIN', status: 'valid', expect: { roc: 'ROC Kolkata-II' } },
  { input: 'U49224DC2026PTC473893', kind: 'CIN', status: 'valid', expect: { roc: 'ROC Delhi-II' } },
  { input: 'U91990OR2021NPL036045', kind: 'CIN', status: 'valid', expect: { typeCode: 'NPL' } },
  { input: 'U74999DL2017FTC313242', kind: 'CIN', status: 'valid', expect: { typeCode: 'FTC', state: 'Delhi' } },
];

/** §13.2 Normalisation: valid, with the cleaned form recorded. */
export const NORMALISATION: readonly ResearchCase[] = [
  { input: 'l17110mh1973plc019786', kind: 'CIN', status: 'valid', expect: { normalized: 'L17110MH1973PLC019786' } },
  { input: '  L17110MH1973PLC019786  ', kind: 'CIN', status: 'valid', expect: { normalized: 'L17110MH1973PLC019786' } },
  { input: 'L17110 MH 1973 PLC 019786', kind: 'CIN', status: 'valid', expect: { normalized: 'L17110MH1973PLC019786' } },
  { input: 'L17110-MH-1973-PLC-019786', kind: 'CIN', status: 'valid', expect: { normalized: 'L17110MH1973PLC019786' } },
  { input: 'Ｌ17110MH1973PLC019786', kind: 'CIN', status: 'valid', expect: { normalized: 'L17110MH1973PLC019786' }, note: 'full-width L' },
  { input: 'L17110MH1973PLC019786\u200B', kind: 'CIN', status: 'valid', expect: { normalized: 'L17110MH1973PLC019786' }, note: 'zero-width space' },
  { input: 'aaa-1234', kind: 'LLPIN', status: 'valid', expect: { normalized: 'AAA-1234' } },
  { input: 'AAA1234', kind: 'LLPIN', status: 'valid', expect: { normalized: 'AAA-1234' } },
  { input: 'AAA 1234', kind: 'LLPIN', status: 'valid', expect: { normalized: 'AAA-1234' } },
];

/** §13.3 Structural errors. */
export const STRUCTURAL_ERRORS: readonly ResearchCase[] = [
  { input: 'L17110MH1973PLC01978', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'] },
  { input: 'L17110MH1973PLC0197861', kind: 'CIN', status: 'invalid', codes: ['CIN_LENGTH'] },
  { input: 'X17110MH1973PLC019786', kind: 'CIN', status: 'invalid', codes: ['LISTING_INVALID'] },
  { input: 'L1711OMH1973PLC019786', kind: 'CIN', status: 'invalid', codes: ['CHAR_CLASS'], note: 'letter O in the industry code' },
  { input: 'L17110M41973PLC019786', kind: 'CIN', status: 'invalid', codes: ['CHAR_CLASS'] },
  { input: 'L17110MH19A3PLC019786', kind: 'CIN', status: 'invalid', codes: ['CHAR_CLASS'] },
  { input: 'L17110MH2031PLC019786', kind: 'CIN', status: 'invalid', codes: ['YEAR_IN_FUTURE'] },
  { input: 'L17110MH1700PLC019786', kind: 'CIN', status: 'invalid', codes: ['YEAR_TOO_EARLY'] },
  { input: 'L17110MH1973P1C019786', kind: 'CIN', status: 'invalid', codes: ['CHAR_CLASS'] },
  { input: 'L17110MH1973PLC0197A6', kind: 'CIN', status: 'invalid', codes: ['CHAR_CLASS'] },
  { input: 'L17110MH1973PLC01978@', kind: 'CIN', status: 'invalid', codes: ['ILLEGAL_CHARACTER'] },
  { input: 'AA-1234', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'] },
  { input: 'AAAA-1234', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'] },
  { input: 'AAA-123', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'] },
  { input: 'AAA-12345', kind: 'LLPIN', status: 'invalid', codes: ['LLPIN_LENGTH'] },
  { input: '123-ABCD', kind: 'LLPIN', status: 'invalid', codes: ['CHAR_CLASS'] },
  { input: 'L17110MH1973PLC019786'.replace('L', 'А'), kind: 'CIN', status: 'invalid', codes: ['HOMOGLYPH'], note: 'Cyrillic А' },
];

/** §13.4 Warnings: structurally valid, but worth checking. */
export const WARNINGS: readonly ResearchCase[] = [
  { input: 'U72200XY2020PTC123456', kind: 'CIN', status: 'warning', codes: ['ROC_UNRECOGNISED'] },
  { input: 'U72200CG2020PTC123456', kind: 'CIN', status: 'warning', codes: ['ROC_UNRECOGNISED'] },
  { input: 'U72200UK2020PTC123456', kind: 'CIN', status: 'warning', codes: ['ROC_UNRECOGNISED'] },
  { input: 'U72200LA2020PTC123456', kind: 'CIN', status: 'warning', codes: ['ROC_UNRECOGNISED'] },
  { input: 'U72200MH2020XYZ123456', kind: 'CIN', status: 'warning', codes: ['TYPE_UNRECOGNISED'] },
  { input: 'L72200MH2020PTC123456', kind: 'CIN', status: 'warning', codes: ['LISTED_TYPE_MISMATCH'] },
  { input: 'L72200MH2020OPC123456', kind: 'CIN', status: 'warning', codes: ['LISTED_TYPE_MISMATCH'] },
  { input: 'U72200MH2010OPC123456', kind: 'CIN', status: 'warning', codes: ['OPC_BEFORE_2014'] },
  { input: 'U72200MH2020FLC123456', kind: 'CIN', status: 'valid', codes: ['DISPUTED_TYPE_CODE'], note: 'info only' },
  { input: 'U72200MH2020PTC000000', kind: 'CIN', status: 'warning', codes: ['REGISTRATION_ALL_ZEROS'] },
];

/** §13.5 Other identifiers & junk. */
export const OTHERS: readonly ResearchCase[] = [
  { input: 'F01234', kind: 'FCRN', status: 'invalid', codes: ['OTHER_IDENTIFIER'] },
  { input: '27AAACR5055K1ZX', kind: 'GSTIN', status: 'invalid', codes: ['OTHER_IDENTIFIER'] },
  { input: 'AAACR5055K', kind: 'PAN', status: 'invalid', codes: ['OTHER_IDENTIFIER'] },
  { input: '00012345', kind: 'DIN', status: 'invalid', codes: ['OTHER_IDENTIFIER'] },
  { input: 'hello', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  { input: '12345', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
  { input: '🙂', kind: 'UNKNOWN', status: 'invalid', codes: ['NOT_AN_IDENTIFIER'] },
];

export const ALL_RESEARCH_CASES = [...REAL_CINS, ...NORMALISATION, ...STRUCTURAL_ERRORS, ...WARNINGS, ...OTHERS];
