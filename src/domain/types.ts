/**
 * Core domain types. Pure TypeScript: no React, no DOM, no clock.
 * See docs/ARCHITECTURE.md §2.
 */

// ── Input ────────────────────────────────────────────────────────────

export interface InputLine {
  /** 1-based line number in the pasted text. */
  readonly lineNumber: number;
  /** 0-based index when one line held several identifiers ("A, B"). */
  readonly index: number;
  /** Exactly what the user pasted for this identifier. Never mutated. */
  readonly raw: string;
  /** Set when this identifier was pulled out of a longer line. */
  readonly extractedFrom: string | null;
}

export type NormalizationChange =
  | { readonly kind: 'removedInvisible'; readonly count: number }
  | { readonly kind: 'removedQuotes' }
  | { readonly kind: 'foldedWidth' }
  | { readonly kind: 'trimmed' }
  | { readonly kind: 'uppercased' }
  | { readonly kind: 'removedWhitespace'; readonly count: number }
  | { readonly kind: 'removedSeparators'; readonly chars: readonly string[] }
  | { readonly kind: 'insertedLlpinHyphen' };

/** A run of spaces and/or separators that was removed, located by how many letters/digits came before it. */
export interface Break {
  readonly after: number;
  readonly chars: string;
}

export interface Normalized {
  readonly value: string;
  readonly changes: readonly NormalizationChange[];
  /** Where the user's spaces and separators were, so a hyphen inside a segment can be flagged. */
  readonly breaks?: readonly Break[];
}

// ── Kinds & segments ─────────────────────────────────────────────────

export type OtherIdentifierKind = 'FCRN' | 'GSTIN' | 'PAN' | 'DIN';
export type IdentifierKind = 'CIN' | 'LLPIN' | OtherIdentifierKind | 'UNKNOWN';

export type CinSegmentName =
  | 'listing'
  | 'industry'
  | 'state'
  | 'year'
  | 'companyType'
  | 'registration';
export type LlpinSegmentName = 'llpinLetters' | 'llpinDigits';
export type SegmentName = CinSegmentName | LlpinSegmentName;

export type CharClass = 'letter' | 'digit';

export interface SegmentSpec<N extends SegmentName = SegmentName> {
  readonly name: N;
  /** 1-based position of the first character. */
  readonly start: number;
  readonly length: number;
  readonly charClass: CharClass;
}

// ── Evidence (mirrors DOMAIN_RESEARCH.md tags) ───────────────────────

export type Evidence = 'official' | 'observed' | 'secondary' | 'conflict' | 'assumption';

// ── Reference data ───────────────────────────────────────────────────

export interface RocInfo {
  readonly code: string;
  readonly state: string;
  /** Registrar office when the code is narrower than the whole state, e.g. "ROC Pune". */
  readonly roc: string | null;
  readonly era: 'current' | 'legacy' | 'new-2026';
  /** For legacy codes: the code(s) newer CINs use. */
  readonly replacedBy: readonly string[];
  readonly note: string | null;
  readonly evidence: Evidence;
}

export type CompanyCategory =
  | 'public'
  | 'private'
  | 'opc'
  | 'government'
  | 'section8'
  | 'foreign-subsidiary'
  | 'guarantee'
  | 'unlimited';

export interface CompanyTypeInfo {
  readonly code: string;
  readonly label: string;
  readonly category: CompanyCategory;
  /** Whether this kind of company can, in the normal course, have listed shares. */
  readonly canBeListed: boolean;
  readonly legalBasis: string | null;
  /** Set when sources disagree on what the code means. */
  readonly disputed: string | null;
  readonly evidence: Evidence;
}

// ── Issues (error taxonomy, ARCHITECTURE.md §4) ──────────────────────

export interface SegmentLengthHint {
  readonly segment: CinSegmentName;
  readonly actual: number;
  readonly expected: number;
}

export type Issue =
  // errors
  | { readonly code: 'CIN_LENGTH'; readonly actual: number; readonly hints: readonly SegmentLengthHint[] }
  | {
      readonly code: 'CHAR_CLASS';
      readonly position: number;
      readonly segment: SegmentName;
      readonly expected: CharClass;
      readonly found: string;
      readonly suggestion: string | null;
    }
  | {
      readonly code: 'HOMOGLYPH';
      readonly position: number;
      readonly found: string;
      readonly looksLike: string;
      readonly script: string;
    }
  | {
      readonly code: 'ILLEGAL_CHARACTER';
      readonly position: number;
      readonly found: string;
      /** Set for digits from Indian scripts, e.g. Devanagari "१" → "1". */
      readonly suggestion: string | null;
      readonly script: string | null;
    }
  | { readonly code: 'LISTING_INVALID'; readonly found: string }
  | { readonly code: 'YEAR_IN_FUTURE'; readonly year: number; readonly referenceYear: number }
  | { readonly code: 'YEAR_TOO_EARLY'; readonly year: number; readonly minYear: number }
  | {
      readonly code: 'LLPIN_LENGTH';
      readonly actual: number;
      readonly letters: number;
      readonly digits: number;
    }
  | { readonly code: 'OTHER_IDENTIFIER'; readonly kind: OtherIdentifierKind }
  | { readonly code: 'NOT_AN_IDENTIFIER' }
  | { readonly code: 'EMPTY' }
  | { readonly code: 'SEPARATOR_MISPLACED'; readonly after: readonly number[] }
  | { readonly code: 'TOO_LONG'; readonly length: number }
  // warnings
  | {
      readonly code: 'ROC_UNRECOGNISED';
      readonly found: string;
      readonly didYouMean: readonly string[];
      readonly confusedWith: string | null;
    }
  | { readonly code: 'TYPE_UNRECOGNISED'; readonly found: string }
  | { readonly code: 'LISTED_TYPE_MISMATCH'; readonly typeCode: string; readonly typeLabel: string }
  | { readonly code: 'OPC_BEFORE_2014'; readonly year: number }
  | { readonly code: 'REGISTRATION_ALL_ZEROS' }
  | { readonly code: 'LLPIN_ALL_ZEROS' }
  // info
  | {
      readonly code: 'LEGACY_ROC_CODE';
      readonly found: string;
      readonly state: string;
      readonly replacedBy: readonly string[];
    }
  | { readonly code: 'DISPUTED_TYPE_CODE'; readonly found: string; readonly note: string }
  | { readonly code: 'DUPLICATE'; readonly firstLine: number };

export type IssueCode = Issue['code'];
export type IssueOf<C extends IssueCode> = Extract<Issue, { code: C }>;
export type Severity = 'error' | 'warning' | 'info';

// ── Decoded values ───────────────────────────────────────────────────

export type Decoded<T> =
  | { readonly status: 'decoded'; readonly raw: string; readonly value: T }
  | { readonly status: 'unrecognised'; readonly raw: string }
  | { readonly status: 'unreadable' };

export interface NotEncoded {
  readonly status: 'notEncoded';
}

export type ListingStatus = 'listed' | 'unlisted';

export interface CinSegments {
  readonly listing: string;
  readonly industry: string;
  readonly state: string;
  readonly year: string;
  readonly companyType: string;
  readonly registration: string;
}

export interface DecodedCin {
  readonly listing: Decoded<ListingStatus>;
  readonly industryCode: Decoded<string>;
  readonly roc: Decoded<RocInfo>;
  readonly year: Decoded<number>;
  readonly companyType: Decoded<CompanyTypeInfo>;
  readonly registrationNumber: Decoded<string>;
}

// ── Results: discriminated union on `kind` ───────────────────────────

export type ResultStatus = 'valid' | 'warning' | 'invalid';

interface ResultBase {
  /** Stable key: `${lineNumber}:${index}`. */
  readonly id: string;
  readonly lineNumber: number;
  /** Exactly what the user pasted. */
  readonly original: string;
  readonly extractedFrom: string | null;
  readonly normalized: Normalized;
  readonly issues: readonly Issue[];
  /** Derived from issues by classify(); never set by hand. */
  readonly status: ResultStatus;
  readonly duplicateOf: number | null;
}

export interface CinResult extends ResultBase {
  readonly kind: 'CIN';
  /** Null when the length is wrong and the segments can't be located. */
  readonly segments: CinSegments | null;
  readonly decoded: DecodedCin;
}

export interface LlpinResult extends ResultBase {
  readonly kind: 'LLPIN';
  /** Canonical display form (AAA-1234) when the structure is valid. */
  readonly display: string | null;
  /** Typed so the UI cannot forget to say what an LLPIN does NOT contain. */
  readonly notEncoded: {
    readonly listing: NotEncoded;
    readonly state: NotEncoded;
    readonly year: NotEncoded;
    readonly companyType: NotEncoded;
  };
}

export interface OtherIdentifierResult extends ResultBase {
  readonly kind: OtherIdentifierKind;
}

export interface UnknownResult extends ResultBase {
  readonly kind: 'UNKNOWN';
}

export type CheckResult = CinResult | LlpinResult | OtherIdentifierResult | UnknownResult;

// ── Batch ────────────────────────────────────────────────────────────

export interface CheckOptions {
  /** Injected so the validator is deterministic (ARCHITECTURE.md P5). */
  readonly referenceYear: number;
  readonly maxIdentifiers?: number;
}

export interface BatchSummary {
  readonly total: number;
  readonly valid: number;
  readonly warning: number;
  readonly invalid: number;
  readonly cins: number;
  readonly llpins: number;
  readonly other: number;
  readonly duplicates: number;
  readonly blankLinesIgnored: number;
  readonly headerSkipped: boolean;
}

export interface BatchResult {
  readonly results: readonly CheckResult[];
  readonly summary: BatchSummary;
  readonly truncated: { readonly kept: number; readonly dropped: number } | null;
}
