# ARCHITECTURE.md: CIN / LLPIN checker

> Phase 2 design, based on [DOMAIN_RESEARCH.md](DOMAIN_RESEARCH.md). **No code has been written yet.** This document is for review and approval.
> Stack: React · TypeScript (strict) · Vite · Tailwind CSS · Vitest · React Testing Library.

---

## 0. Architectural principles (the "why" behind everything below)

| # | Principle | Consequence |
|---|---|---|
| P1 | **The domain is a pure library; React is a thin shell.** | `src/domain/**` imports nothing from React or the DOM. It could be published as an npm package, run in Node, or run in a Web Worker without changes. |
| P2 | **Data, not code, for anything the government can change.** | ROC codes, company types and confusable codes live in typed data tables with `evidence` metadata. A new MCA code (like the 2026 `DC`, `MR`…) is a one-line data edit plus a test, with no logic change. |
| P3 | **Never lose the user's input; never silently fix it.** | Every result carries `original` (byte-for-byte what was pasted) and `normalized`, plus a list of every transformation applied. Only *lossless, meaning-preserving* normalizations are applied. Anything that could change meaning (O→0) is a **suggestion inside an error**, never a fix. |
| P4 | **Errors are data, messages are presentation.** | Validators emit typed `Issue` objects (code + structured params). A separate message layer turns them into English. Tests assert on codes, not strings, so copy can change freely. |
| P5 | **Determinism.** | No `Date.now()`, randomness or locale-dependent APIs inside the domain. The current year is **injected** (`options.referenceYear`). Same input + same options → identical output. |
| P6 | **Unknown ≠ invalid.** | Directly from the research: unrecognised but well-formed codes produce *warnings*. Only structural violations are *errors*. |
| P7 | **Table-driven, not if-driven.** | CIN segments, consistency rules and message formatters are arrays or maps iterated by small generic functions. No 200-line `if/else` chains. |
| P8 | **No runtime dependencies beyond React.** | No UI kit, no state library, no validation library. Fewer moving parts, a smaller bundle, nothing to audit. |

### Justified absences (asked for in the brief)
- **No backend / database / API:** validation is pure string logic over static tables (well under 1 MB of logic and data). A server would add latency, cost, an availability risk and, above all, a **privacy liability**: CAs and lawyers paste client lists. Keeping everything in the browser means *nothing leaves the device*, and we can say so in the UI.
- **No authentication:** there's nothing to protect and no per-user state.
- **No MCA lookup:** there is no free, public, unauthenticated MCA API. Scraping would be fragile and likely against terms. Existence checks are explicitly out of scope (research §10). *Possible later step:* a "View on FileSure" deep link, which is a plain URL, not an API call.
- **No LLM at runtime:** validation must be deterministic, explainable, instant and offline.
- **No Web Worker (yet):** estimated cost is ~1–3 µs per line → 10,000 lines ≈ 10–30 ms on the main thread. A worker adds message-passing complexity for no visible benefit. Because of P1, moving `checkBatch` into a worker later is a ~20-line change if profiling ever shows a need.
- **No global state library:** the whole app state is one string plus a filter (§5).

---

## 1. Folder structure

```
cin-checker/
├─ index.html
├─ package.json · tsconfig.json · vite.config.ts · tailwind.config.ts · eslint.config.js
├─ .github/workflows/ci.yml            # typecheck → lint → test → build (→ deploy)
├─ docs/
│  ├─ DOMAIN_RESEARCH.md
│  └─ ARCHITECTURE.md
├─ ai-chats/                           # exported AI conversations (submission requirement)
├─ public/                             # favicon, og-image
└─ src/
   ├─ main.tsx                         # React entry
   ├─ app/
   │  └─ App.tsx                       # layout only: header, checker, footer
   │
   ├─ domain/                          # ── PURE TS. No React, no DOM, no Date.now ──
   │  ├─ index.ts                      # public API: checkBatch, checkIdentifier, types
   │  ├─ types.ts                      # core result / issue types (§2)
   │  │
   │  ├─ input/                        # (1) parsing & normalization
   │  │  ├─ splitInput.ts              # text → InputLine[] (lines, CSV/tab/comma, header row)
   │  │  ├─ normalize.ts               # raw → { value, changes[] } (lossless only)
   │  │  └─ characters.ts              # char classes, homoglyph table (Cyrillic А, Greek Ο…)
   │  │
   │  ├─ detect/
   │  │  └─ detectKind.ts              # normalized → 'CIN' | 'LLPIN' | 'FCRN' | 'GSTIN' | 'PAN' | 'DIN' | 'UNKNOWN'
   │  │
   │  ├─ cin/                          # (2) CIN structural validation
   │  │  ├─ segments.ts                # CIN_SEGMENTS spec table (position, length, char class)
   │  │  ├─ validateCinStructure.ts    # generic loop over the spec → Issue[]
   │  │  ├─ diagnoseLength.ts          # 20/22-char inputs: which segment is short or long?
   │  │  └─ checkCin.ts                # orchestrates structure → decode → rules
   │  │
   │  ├─ llpin/                        # (3) LLPIN structural validation
   │  │  └─ checkLlpin.ts
   │  │
   │  ├─ decode/                       # (4)(5)(6) decoders: code → meaning
   │  │  ├─ decodeListing.ts
   │  │  ├─ decodeState.ts             # uses data/rocCodes + data/confusables
   │  │  ├─ decodeCompanyType.ts       # uses data/companyTypes
   │  │  └─ decodeYear.ts
   │  │
   │  ├─ rules/                        # cross-field consistency (warnings)
   │  │  └─ consistencyRules.ts        # ConsistencyRule[]: L+PTC, OPC<2014, NPL listed…
   │  │
   │  ├─ result/                       # (7) classification
   │  │  └─ classify.ts                # Issue[] → 'valid' | 'warning' | 'invalid'
   │  │
   │  ├─ issues/                       # (8) error taxonomy
   │  │  └─ issueCodes.ts              # Issue discriminated union + severity map
   │  │
   │  ├─ batch/                        # (9) batch processing
   │  │  ├─ checkBatch.ts              # lines → results + duplicates + summary
   │  │  └─ summarize.ts
   │  │
   │  └─ data/                         # versioned reference tables (P2)
   │     ├─ rocCodes.ts                # 47 codes + era + evidence + source URL
   │     ├─ companyTypes.ts            # 12 codes + legal basis + canBeListed
   │     ├─ confusables.ts             # CG→CT, UK→UT/UR, LA→LH …
   │     └─ constants.ts               # MIN_YEAR = 1850, MAX_LINES, MAX_LINE_LENGTH …
   │
   ├─ messages/                        # (8) issue → human text (presentation of errors)
   │  ├─ formatIssue.ts                # exhaustive typed map: IssueCode → formatter
   │  └─ labels.ts                     # "Valid format", segment names, field labels
   │
   ├─ features/checker/                # (10) UI
   │  ├─ CheckerPage.tsx               # composes the panels; owns no logic
   │  ├─ useChecker.ts                 # text state + useDeferredValue + memoised checkBatch
   │  ├─ input/
   │  │  ├─ InputPanel.tsx             # textarea, counter, "Try examples", Clear
   │  │  └─ examples.ts
   │  ├─ summary/
   │  │  ├─ SummaryBar.tsx             # 42 checked · 38 valid · 3 check · 1 invalid
   │  │  └─ FilterTabs.tsx
   │  ├─ results/
   │  │  ├─ ResultsList.tsx            # incremental rendering ("Show 100 more")
   │  │  ├─ ResultCard.tsx             # one identifier; switches on result.kind
   │  │  ├─ CinDetails.tsx
   │  │  ├─ LlpinDetails.tsx
   │  │  ├─ OtherIdentifierNotice.tsx
   │  │  ├─ SegmentStrip.tsx           # colour-coded L|17110|MH|1973|PLC|019786, error chars highlighted
   │  │  ├─ FieldGrid.tsx              # Company/LLP · Listed · State · Year · Type
   │  │  ├─ IssueList.tsx
   │  │  └─ StatusBadge.tsx
   │  ├─ export/
   │  │  ├─ toCsv.ts                   # pure; CSV-injection-safe (§7)
   │  │  └─ ExportActions.tsx          # Download CSV, Copy results
   │  └─ empty/
   │     └─ EmptyState.tsx
   │
   ├─ ui/                              # tiny design-system primitives
   │  ├─ Button.tsx · Badge.tsx · Card.tsx · VisuallyHidden.tsx
   │
   └─ test/
      ├─ fixtures/researchCases.ts     # every test case from DOMAIN_RESEARCH §13
      ├─ arbitraries.ts                # fast-check generators (valid CIN, mutated CIN…)
      └─ setup.ts
```

**Dependency rule (enforced by an ESLint `no-restricted-imports` rule):**
`domain → (nothing)` · `messages → domain` · `features → domain, messages, ui` · `ui → (nothing)`.

---

## 2. Core TypeScript interfaces

`tsconfig`: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`, `"noImplicitOverride": true`, `"noFallthroughCasesInSwitch": true`. ESLint bans `any` (`@typescript-eslint/no-explicit-any: error`).

```ts
// ── Input ────────────────────────────────────────────────────────────
export interface InputLine {
  readonly lineNumber: number;        // 1-based line in the textarea
  readonly raw: string;               // exactly as pasted, never mutated
  readonly splitFrom?: { readonly originalLine: string; readonly index: number }; // when "A, B" was split
}

export type NormalizationChange =
  | { readonly kind: 'trimmed' }
  | { readonly kind: 'uppercased' }
  | { readonly kind: 'removedWhitespace'; readonly count: number }
  | { readonly kind: 'removedSeparators'; readonly chars: readonly string[] } // '-', '.', '/' in CINs
  | { readonly kind: 'removedInvisible'; readonly count: number }            // zero-width, BOM, NBSP
  | { readonly kind: 'foldedWidth' }                                         // full-width Ｌ → L (NFKC)
  | { readonly kind: 'insertedLlpinHyphen' };                                // AAA1234 → AAA-1234 (display form)

export interface Normalized {
  readonly value: string;
  readonly changes: readonly NormalizationChange[];
}

// ── Kinds ────────────────────────────────────────────────────────────
export type IdentifierKind = 'CIN' | 'LLPIN' | 'FCRN' | 'GSTIN' | 'PAN' | 'DIN' | 'UNKNOWN';

// ── Issues (see §4 for the full taxonomy) ────────────────────────────
export type Severity = 'error' | 'warning' | 'info';
export type CinSegmentName = 'listing' | 'industry' | 'state' | 'year' | 'companyType' | 'registration';
export interface CharRange { readonly start: number; readonly end: number } // 1-based, inclusive, on normalized

// ── Decoded values ───────────────────────────────────────────────────
export type Decoded<T> =
  | { readonly status: 'decoded'; readonly raw: string; readonly value: T }
  | { readonly status: 'unrecognised'; readonly raw: string }
  | { readonly status: 'notEncoded'; readonly reason: 'llpin' }   // LLPIN state/year/listing
  | { readonly status: 'unreadable' };                            // segment is structurally broken

export type ListingStatus = 'listed' | 'unlisted';

export interface RocInfo {
  readonly code: string;               // 'PN'
  readonly state: string;              // 'Maharashtra'
  readonly roc: string | null;         // 'ROC Pune' (null when the code = whole state)
  readonly era: 'current' | 'legacy' | 'new-2026';
  readonly note?: string;              // 'Older code for Odisha; newer CINs use OD'
  readonly evidence: Evidence;
}

export interface CompanyTypeInfo {
  readonly code: string;               // 'PTC'
  readonly label: string;              // 'Private limited company'
  readonly category: 'private' | 'public' | 'opc' | 'government' | 'section8' | 'foreign-subsidiary' | 'guarantee' | 'unlimited';
  readonly canBeListed: boolean;
  readonly disputed?: string;          // FLC
  readonly legalBasis?: string;        // 'Companies Act 2013, s.2(68)'
  readonly evidence: Evidence;
}

export type Evidence = 'official' | 'observed' | 'secondary' | 'conflict' | 'assumption';

export interface CinSegments {          // only present when the CIN is exactly 21 chars
  readonly listing: string; readonly industry: string; readonly state: string;
  readonly year: string; readonly companyType: string; readonly registration: string;
}

// ── Results: discriminated union on `kind` ───────────────────────────
interface ResultBase {
  readonly id: string;                         // stable key: `${lineNumber}:${index}`
  readonly lineNumber: number;
  readonly original: string;                   // P3: untouched
  readonly normalized: Normalized;             // P3: separate
  readonly issues: readonly Issue[];
  readonly status: 'valid' | 'warning' | 'invalid';   // derived by classify(), never set by hand
  readonly duplicateOf?: number;               // line number of first occurrence
}

export interface CinResult extends ResultBase {
  readonly kind: 'CIN';
  readonly segments: CinSegments | null;       // null when the length is wrong
  readonly decoded: {
    readonly listing: Decoded<ListingStatus>;
    readonly industryCode: Decoded<string>;    // raw only; never looked up (research §3)
    readonly roc: Decoded<RocInfo>;
    readonly year: Decoded<number>;
    readonly companyType: Decoded<CompanyTypeInfo>;
    readonly registrationNumber: Decoded<string>;
  };
}

export interface LlpinResult extends ResultBase {
  readonly kind: 'LLPIN';
  readonly display: string | null;             // 'AAA-1234' when structurally valid
  // Explicitly typed so the UI cannot "forget" to explain this:
  readonly decoded: {
    readonly listing: { readonly status: 'notEncoded'; readonly reason: 'llpin' };
    readonly roc: { readonly status: 'notEncoded'; readonly reason: 'llpin' };
    readonly year: { readonly status: 'notEncoded'; readonly reason: 'llpin' };
  };
}

export interface OtherIdentifierResult extends ResultBase {
  readonly kind: 'FCRN' | 'GSTIN' | 'PAN' | 'DIN';   // recognised, not validated
}

export interface UnknownResult extends ResultBase {
  readonly kind: 'UNKNOWN';
}

export type CheckResult = CinResult | LlpinResult | OtherIdentifierResult | UnknownResult;

// ── Batch ────────────────────────────────────────────────────────────
export interface CheckOptions {
  readonly referenceYear: number;               // P5: injected, never read from the clock inside domain/
  readonly maxLines?: number;                   // default 10_000
}

export interface BatchSummary {
  readonly total: number; readonly valid: number; readonly warning: number; readonly invalid: number;
  readonly cins: number; readonly llpins: number; readonly other: number;
  readonly duplicates: number; readonly blankLinesIgnored: number;
}

export interface BatchResult {
  readonly results: readonly CheckResult[];
  readonly summary: BatchSummary;
  readonly truncated: { readonly keptLines: number; readonly droppedLines: number } | null;
}

// ── Public API (src/domain/index.ts) ─────────────────────────────────
export declare function checkBatch(text: string, options: CheckOptions): BatchResult;
export declare function checkIdentifier(raw: string, options: CheckOptions): CheckResult;
```

**Why a discriminated union on `kind`:** `ResultCard` does `switch (result.kind)`, and TypeScript narrows each branch. A `CinResult` *has* `segments`; an `LlpinResult` *cannot* have a company type. Impossible states (e.g. an LLP showing "Listed: Yes") are unrepresentable.

**Why `Decoded<T>` with four states instead of `T | null`:** "unknown code", "not encoded in this identifier" and "segment broken" are three different things to tell a CA. `null` would collapse them.

---

## 3. Validation pipeline

```
 textarea string
      │
      ▼
 ① splitInput ──────────► InputLine[]       (blank lines counted & dropped; "A, B" / tabs split;
      │                                       CSV header row "CIN,Name" detected and skipped;
      │                                       cap at MAX_LINES → `truncated`)
      ▼  for each line
 ② normalize ───────────► Normalized         lossless only: NFKC width fold, strip invisible chars,
      │                                       trim, uppercase, drop inner spaces.
      │                                       CIN-only: drop '-', '.', '/' separators.
      │                                       Every step recorded in `changes`.
      ▼
 ③ detectKind ──────────► IdentifierKind     scored shape matching (see below)
      │
      ├── CIN ──► ④a validateCinStructure (spec-table loop) ──► Issue[] (errors)
      │            ├─ length ≠ 21 → diagnoseLength → which segment is short/long
      │            └─ per-position char class → CHAR_CLASS issues (+ O/0, I/1 suggestions, homoglyphs)
      │           ④b decode segments that are structurally OK (listing, ROC, year, type)
      │                 → Decoded<…> + issues (unrecognised → warning; legacy → info)
      │           ④c consistencyRules (only if no structural errors) → warnings
      │
      ├── LLPIN ► ④ checkLlpin → shape issues; display form AAA-1234
      ├── FCRN/GSTIN/PAN/DIN ► info issue "This is a GSTIN, not a CIN"
      └── UNKNOWN ► NOT_AN_IDENTIFIER (+ TOO_LONG if > MAX_LINE_LENGTH)
      │
      ▼
 ⑤ classify(issues) ────► status             any error → invalid · any warning → warning · else valid
      │                                       (info never changes status)
      ▼
 ⑥ batch: mark duplicates (by normalized value), build summary
      │
      ▼
 BatchResult ──► React
```

### Key algorithms

**③ detectKind: scored, not first-match.** Each kind has a *loose* shape (e.g. CIN-like = starts with L/U, or has length 19–23 with letter-digit runs resembling the 6 segments). The highest-scoring kind wins, so `L17110MH1973PLC01978` (20 chars) is still treated as a *broken CIN* and gets CIN-specific errors, not "unknown identifier". Exact patterns for GSTIN (`\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]`), PAN (`[A-Z]{5}\d{4}[A-Z]`) and DIN (`\d{8}`) are checked first because they are unambiguous.

**④a spec table: no giant conditionals.**
```ts
export const CIN_SEGMENTS = [
  { name: 'listing',      start: 1,  length: 1, charClass: 'letter' },
  { name: 'industry',     start: 2,  length: 5, charClass: 'digit'  },
  { name: 'state',        start: 7,  length: 2, charClass: 'letter' },
  { name: 'year',         start: 9,  length: 4, charClass: 'digit'  },
  { name: 'companyType',  start: 13, length: 3, charClass: 'letter' },
  { name: 'registration', start: 16, length: 6, charClass: 'digit'  },
] as const satisfies readonly SegmentSpec[];
```
One generic loop checks every position against its segment's class and emits `CHAR_CLASS` with `{ position, segment, expected, found, suggestion }`.

**diagnoseLength:** when the length is not 21, match a *relaxed* pattern `^([A-Z]+)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$` and compare each run's length with the spec → "Industry code has 4 digits; it needs 5." If even the relaxed pattern fails, fall back to "Has 20 characters; a CIN has 21."

**④c consistency rules as data:**
```ts
export interface ConsistencyRule {
  readonly id: string;
  readonly check: (d: DecodedCin) => Issue | null;   // pure, tiny, independently testable
}
export const CONSISTENCY_RULES: readonly ConsistencyRule[] = [listedPrivate, opcBefore2014, listedSection8, …];
```

**Normalization safety contract (P3), tested as a property:**
- Allowed: case, whitespace, invisible chars, Unicode *width* folding, separator punctuation in CINs.
- **Never:** letter↔digit substitution (O/0, I/1, S/5, B/8), homoglyph replacement (Cyrillic А → A), truncation, or padding with zeros.
- Those produce **errors with a suggestion** ("Position 6 is the letter O. Did you mean the digit 0?"), so the user decides.

---

## 4. Error taxonomy

Every issue is `{ code, severity, …typed params }`. Severity is **fixed per code** (a lookup table), so a validator cannot accidentally emit a "warning" for a structural error.

### Errors → `invalid`
| Code | Params | Example message |
|---|---|---|
| `CIN_LENGTH` | `actual`, `segmentHint?` | "Has 20 characters; a CIN has 21. The registration number (last part) has 5 digits; it needs 6." |
| `CHAR_CLASS` | `position`, `segment`, `expected`, `found`, `suggestion?` | "Position 6 is the letter 'O'. The industry code needs digits. Did you mean '0'?" |
| `HOMOGLYPH` | `position`, `found`, `looksLike` | "Position 1 is a Cyrillic 'А' that looks like the Latin 'A'. Retype this character." |
| `ILLEGAL_CHARACTER` | `position`, `found` | "Position 21 is '@'. CINs contain only letters and digits." |
| `LISTING_INVALID` | `found` | "Starts with 'X'. A CIN starts with L (listed) or U (unlisted)." |
| `YEAR_IN_FUTURE` | `year`, `referenceYear` | "Year 2031 is in the future." |
| `YEAR_TOO_EARLY` | `year`, `minYear` | "Year 1700 is before Indian company law began (1850)." |
| `LLPIN_SHAPE` | `lettersFound`, `digitsFound` | "Has 2 letters and 4 digits. An LLPIN is 3 letters then 4 digits, like AAA-1234." |
| `NOT_AN_IDENTIFIER` | — | "This doesn't look like a CIN or LLPIN." |
| `TOO_LONG` | `length` | "This line has 5,000 characters, which is too long to be an identifier." |

### Warnings → `warning` (structure OK, but check)
| Code | Params | Example message |
|---|---|---|
| `ROC_UNRECOGNISED` | `code`, `didYouMean[]` | "'CG' isn't a CIN state code. Did you mean CT (Chhattisgarh)? 'CG' is the vehicle code." |
| `TYPE_UNRECOGNISED` | `code` | "'XYZ' isn't a company type we recognise. The format is otherwise correct." |
| `LISTED_BUT_PRIVATE` | `typeCode` | "Marked listed (L), but private companies (PTC) can't normally list shares. Check the first letter." |
| `OPC_BEFORE_2014` | `year` | "One Person Companies exist only from April 2014. This says 2010." |
| `LISTED_SECTION_8` | — | "Section 8 (not-for-profit) companies are not normally listed." |
| `REGISTRATION_ALL_ZEROS` | — | "Registration number 000000 is unusual." |

### Info → no status change
| Code | Example message |
|---|---|
| `LEGACY_ROC_CODE` | "OR is the older code for Odisha; newer CINs use OD." |
| `DISPUTED_TYPE_CODE` | "FLC's meaning differs between sources (foreign-subsidiary public company vs. financial lease company)." |
| `OTHER_IDENTIFIER` (`kind`) | "This is a GSTIN, not a CIN." |
| `DUPLICATE` (`firstLine`) | "Same as line 3." |
| `NORMALIZED` (`changes`) | "We removed spaces and changed letters to capitals." |

### Message layer: exhaustive by construction
```ts
type Formatters = { [K in Issue['code']]: (issue: Extract<Issue, { code: K }>) => Message };
// Message = { title: string; detail?: string; fix?: string }
```
Adding a new issue code without a message is a **compile error**, not a runtime blank.

---

## 5. State and data-flow architecture

```
┌──────────────────────────── useChecker() ─────────────────────────────┐
│  const [text, setText]      = useState('')          ← single source of truth
│  const deferredText         = useDeferredValue(text) ← typing never blocks
│  const referenceYear        = useMemo(() => new Date().getFullYear(), [])  ← clock read ONCE, at the edge
│  const batch                = useMemo(() => checkBatch(deferredText, { referenceYear }), [deferredText])
│  const [filter, setFilter]  = useState<'all'|'valid'|'warning'|'invalid'>('all')
│  const visible              = useMemo(() => filterResults(batch.results, filter), [batch, filter])
│  const isStale              = text !== deferredText   ← subtle "checking…" indicator
└────────────────────────────────────────────────────────────────────────┘
        │ props down only (no context needed: tree depth ≤ 4)
        ▼
CheckerPage ─┬─ InputPanel      (text, setText, lineCount)
             ├─ SummaryBar      (batch.summary)
             ├─ FilterTabs      (filter, setFilter, counts)
             ├─ ExportActions   (batch.results)     ← pure toCsv(); Blob download; clipboard
             └─ ResultsList     (visible)           ← renders 100, "Show more" (no virtualization lib)
                   └─ ResultCard(result) → switch(result.kind) → CinDetails | LlpinDetails | …
```

Decisions:
- **Live checking, not a "Check" button.** Results appear as you paste, so there's no instruction needed, which suits "clear the first time, with no instructions". `useDeferredValue` keeps typing smooth even at 10k lines.
- **Derived state only.** Results are *computed* from text, never stored. There's nothing to keep in sync and no stale-state bugs.
- **No persistence, no URL state.** Pasted client lists are sensitive. We don't write them to `localStorage` or the URL. (Trade-off: a refresh loses the input. Acceptable, and stated in the UI as a privacy feature.)
- **Rendering cap:** domain processing of 10k lines is cheap; *rendering* 10k cards is not. ResultsList renders in pages of 100 with "Show 100 more", and the filter tabs let users jump to the 3 invalid ones among 10,000. This was chosen over a virtualization library because mobile cards have variable heights (fiddly with windowing) and it adds no dependency.
- **Responsive layout:** the same `ResultCard`. On ≥ md screens it's a dense row (status · original · type · state · year · listed) that expands for detail. On phones it's a stacked card. One component, Tailwind breakpoints, no duplicated logic.

---

## 6. Testing strategy

| Layer | Tool | What | Why it matters |
|---|---|---|---|
| **Research fixtures** | Vitest `it.each` | Every case from DOMAIN_RESEARCH §13 (~70) as `{ input, expectStatus, expectCodes[], expectDecoded? }` | The research document *is* the spec; this proves the code matches it. Assertions are on **issue codes**, not English. |
| **Unit: pure modules** | Vitest | normalize, splitInput, detectKind, segments loop, diagnoseLength, each decoder, each consistency rule, classify, toCsv | Small and fast; failures point to one module. |
| **Property-based** | `fast-check` (dev dep) | ① `checkIdentifier` **never throws** for any string. ② `status === 'invalid'` ⇔ some issue has severity `error`. ③ `normalize` is **idempotent**. ④ Any generated CIN with known codes and a past year → `valid`. ⑤ **Safety:** mutating one digit position of a valid CIN to a letter → never `valid` (proves no silent O→0). ⑥ `original` always equals the input byte-for-byte. | Catches the edge cases nobody writes by hand (emoji, surrogate pairs, RTL marks). |
| **Message completeness** | Vitest + types | Every `IssueCode` has a formatter whose output is non-empty and contains no `undefined` or `NaN` | Guarantees actionable messages. |
| **Determinism** | Vitest | The same batch run twice → deep-equal; `referenceYear` controls the future-year boundary (2026 valid, 2027 invalid when ref = 2026) | P5. |
| **Performance budget** | Vitest | `checkBatch` of 10,000 mixed lines < 200 ms in CI | Guards against an accidental O(n²) duplicate check. |
| **Components** | RTL + jsdom | Empty state shown on load · paste → summary counts · filter tabs narrow the list · invalid card shows the position-specific message · LLPIN card says "Not encoded in LLPIN" · Clear resets · CSV export button produces the expected content · keyboard-only flow | Tests behaviour as a user sees it (queries by role and label, not class names). |
| **Accessibility** | `vitest-axe` on key states | No violations; status is not conveyed by colour alone | Design score; real users. |
| **Static** | `tsc --noEmit`, ESLint | strict TS, no `any`, import-boundary rule | Architecture stays enforced, not just documented. |

CI (GitHub Actions): `typecheck → lint → test (with coverage) → build` on every push. Deploy only from `main`. Coverage target: **≥ 95% for `src/domain`**. UI coverage is behaviour-led, not percentage-chased.

---

## 7. Potential failure points (and mitigations)

| # | Risk | Mitigation |
|---|---|---|
| F1 | **Reference tables go stale.** MCA added 5 ROC codes in 2026; more will come. | Unknown codes → *warning*, never *error* (P6). Data in one file with `evidence` and a source URL per row. "Data last reviewed: Dec 2026" shown in the footer. |
| F2 | **Normalization over-reaches** and turns an invalid ID valid. | Explicit allow-list of lossless transforms. Property test ⑤. Every change is listed in `changes` and shown to the user. |
| F3 | **Homoglyphs.** A Cyrillic `А` or Greek `Ο` pasted from a PDF looks identical and fails confusingly. | `characters.ts` homoglyph table → a dedicated `HOMOGLYPH` error naming the script. Not auto-replaced (F2). |
| F4 | **Splitting heuristics misfire.** "Reliance Industries, L17110…" (CSV row with a name). | Split only on commas/tabs/semicolons when **≥ 2 tokens look like identifiers**. Otherwise, extract the identifier-looking token and record `splitFrom`. Tested with real CSV and Excel-paste shapes. |
| F5 | **Misclassification of near-misses** (`AAA-12345`: broken LLPIN, or unknown?). | Scored `detectKind` with tie-break rules plus fixtures for near-misses of each kind. |
| F6 | **Misleading partial decode.** An invalid CIN still shows "Private company · Maharashtra". | For invalid results, decoded fields render as *"Read from an invalid CIN"* in muted style, and segments containing errors show "—". |
| F7 | **Year boundary and clock.** The user's clock is wrong, or it's 31 Dec IST vs UTC. | The domain uses the injected `referenceYear`. The UI reads the local clock once. Off-by-one risk only on New Year's Eve, documented. |
| F8 | **CSV/formula injection** in export: an "identifier" like `=HYPERLINK(...)` opens a live formula in Excel. | `toCsv` prefixes cells starting with `= + - @ \t \r` with `'`, and quotes and escapes every cell. Unit-tested. |
| F9 | **XSS.** | React escapes by default. `dangerouslySetInnerHTML` is banned via ESLint. |
| F10 | **Huge input freezes the tab** (a 50 MB paste). | `MAX_LINES` (10,000) and `MAX_LINE_LENGTH` (100) caps with a visible "We checked the first 10,000 lines" banner. Rendering is paged. |
| F11 | **Colour-only status** fails colour-blind users and grayscale printing. | Icon + text label + colour on every status. |
| F12 | **Overclaiming** ("Valid company"). | Copy lives in `messages/labels.ts`. A test asserts that no UI string contains "verified" or "genuine". |
| F13 | **Domain research is wrong** (e.g. TS vs TG, FLC). | Fixing it is a data change plus a fixture. Open questions from research §11 are tracked as `evidence: 'conflict'` and surfaced as *info*, not certainty. |

---

## 8. Build order (after approval)

1. Scaffold (Vite + TS strict + Tailwind + Vitest + ESLint boundaries + CI).
2. `domain/data` + `domain/types` + `issues`.
3. `input` → `detect` → `cin` → `llpin` → `decode` → `rules` → `classify` → `batch`, **test-first against the research fixtures**.
4. `messages` (exhaustive formatter).
5. UI: empty state → input → summary → result card → filters → export → responsive and a11y pass.
6. Deploy (Vercel or GitHub Pages), README, ai-chats export.

---

## 9. Changes made during implementation (vs. the approved design above)

| Change | Why |
|---|---|
| `OTHER_IDENTIFIER` (GSTIN/PAN/FCRN/DIN pasted by mistake) is an **error**, not *info*. | As *info* it would have been counted as "Valid format", which is wrong: a GSTIN is not a valid CIN. |
| The planned `NORMALIZED` issue was dropped. Clean-up is reported from `normalized.changes` instead. | Avoids storing the same fact twice. Cleaning isn't a problem with the identifier. |
| An **invalid** LLPIN keeps the user's own separators (`AA-1234`, not `AA1234`). Positions count letters and digits only. | In the browser, "AA-1234 → AA1234, we removed '-'" read as if we had changed the user's input to something else. |
| A CIN of the wrong length shows **no** decoded fields. | The first version showed six "— Couldn't be read" fields, which is pure noise. |
| Issues are shown **above** the decoded fields. | On an invalid card, "what's wrong" is what the user must act on. On mobile it was below the fold. |
| Field grid uses **container queries** (`@container`) instead of viewport breakpoints. | The results column is narrower than the viewport, so six columns were cramped on laptops. |
| `LISTED_SECTION_8` was folded into one data-driven rule, `LISTED_TYPE_MISMATCH`, using `canBeListed` from the company-type table. | One rule instead of one per type. Covers PTC, OPC, NPL, FTC, GAT and ULT. |

**Measured:** 185 tests pass (61 research fixtures, 8 property tests, axe accessibility scan). Coverage is 97.7% of statements. 10,000 lines are checked and rendered in about 0.8 s in the dev build. The production bundle is 82 kB gzipped.

## 10. Phase 4: QA audit (edge-case matrix)

The audit wrote **218 matrix rows** (`docs/TEST_MATRIX.md`, generated from `src/test/edgeCases/`). Running them found **8 defects in the validator**. Each was fixed in the code, and no expectation was loosened to make a test pass:

| # | Defect | Fix |
|---|---|---|
| 1 | A valid CIN with lots of surrounding spaces was rejected as `TOO_LONG`, because length was judged before clean-up. | Raw-line DoS cap (1,000) first. The 100-character limit now applies after clean-up. |
| 2 | `"L17110…"` (a quoted CSV cell) was "not an identifier". | One matching pair of quotes is removed and the change is reported (`removedQuotes`). |
| 3 | `L17110…,` (trailing comma from a CSV column) was invalid at 22 characters. | Empty cells at either end of a line are dropped before the whole-line check. |
| 4 | Digit-for-letter hints ignored the code lists: `P1C` suggested "I" (PIC), `117110…` suggested "I". | For listing, state and type, a hint is given only if it produces a known code (`P1C`→L, `0D`→O, `T5`→S). Otherwise no hint is given. |
| 5 | `@17110MH…`, a letter-filled industry code, or a stray quote made a CIN "not an identifier". | Shape detection now accepts 15 or more of 21 positions with the right letter/digit class, or a CIN with a stray character stuck to it. |
| 6 | Devanagari, Gujarati, Tamil and other native digits made a CIN "not an identifier". NFKC doesn't convert them. | Detected and reported as `ILLEGAL_CHARACTER` with the script name and the ASCII digit to type. Never converted silently. |
| 7 | `AAB--1234` and `A-A-B-1234` were silently **valid**. | New `SEPARATOR_MISPLACED` warning. Separators are accepted only at segment boundaries, one per boundary. |
| 8 | **Performance:** 10,000 lines of `a,a,a,…` took **22 s** (each of 500 fields was normalised). | Splitting is capped at 50 parts, tokens over 40 characters are never checked for an identifier, and break-finding is linear and skipped on long lines. Now about 1–2 s. |

Also added: `EMPTY` for a line that is empty or only invisible characters (direct calls; in a batch such lines are counted as blank), and control characters shown as `U+XXXX` in messages.

**Year floor (1850): kept as an error.** It was reviewed because the brief says not to reject historical years without justification. The CIN year is the year of registration under an Indian companies law, and the first such law was the Joint Stock Companies Act, 1850 (ICSI, *History of Companies Act in India*). Real old CINs pass, such as `L99999MH1863PLC000002` (Bombay Burmah, 1863), which is a test row. The evidence for 1850 is secondary (ICSI and law-history sources, not an MCA notice). If a reviewer prefers, changing `YEAR_TOO_EARLY` to a warning is a one-line change in `severity.ts`.
