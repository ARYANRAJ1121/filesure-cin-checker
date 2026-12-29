# CIN & LLPIN Checker

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs), one per line. For each one, the page tells you:

- whether the **format** is valid and, if not, **exactly which character is wrong and what was probably meant**
- **Company or LLP**
- **Listed or unlisted**
- **State** (and Registrar of Companies)
- **Year of incorporation**
- **Company type** (public, private, OPC, government, Section 8, and so on)

**Live:** https://aryanraj1121.github.io/filesure-cin-checker/. Press **Try with examples** to see every kind of result.

> **Scope:** this checks the *format* of a number. It does not confirm that the company exists, is active, or that this is its current CIN. That needs the MCA's own records.

| Where to look | What's there |
|---|---|
| [docs/DOMAIN_RESEARCH.md](docs/DOMAIN_RESEARCH.md) | Every rule and code, its source, and how sure we are of it |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Design decisions, the trade-offs, and where the build deviated |
| [docs/TEST_MATRIX.md](docs/TEST_MATRIX.md) | 218 edge cases and what the checker says for each |
| [docs/DESIGN_REVIEW.md](docs/DESIGN_REVIEW.md) | 17 usability issues found as a first-time user, what was fixed, before/after measurements |
| [ai-chats/](ai-chats/) | The AI conversation this was built in |

## Using it

1. **Paste** numbers into the box, from Excel, a PDF or an email. Results update as you type. Spaces, lower case, hyphens, quotes and `Name, CIN` rows are cleaned up, and the result says what was cleaned.
2. **Read** each result. It has a status, the number split into its parts, and a one-line summary, e.g. *Listed company · Maharashtra · incorporated 1973 · Public limited company*. If something is wrong, it says what and how to fix it: *"Character 6 is 'O', but the industry code needs a digit here. Did you mean '0'?"* Click **Line N** to jump to that line in the box and fix it there.
3. **Filter** by **Valid / Needs review / Not valid**. Then **Copy for Excel** or **Download CSV**. Both always include every result.

| Status | Meaning |
|---|---|
| **Valid format** | Every part is well-formed and every code is known. |
| **Needs review** | Well-formed, but something needs a human look. Examples: an unknown state or type code (MCA added five ROC codes in 2026), a listed company with a type that can't be listed, or an OPC dated before 2014. |
| **Not valid** | It can't be a correct CIN or LLPIN. |

Everything runs in your browser. Nothing you paste is uploaded or stored.

## How a CIN is read

```
L  17110  MH  1973  PLC  019786
│  │      │   │     │    └─ registration number (6 digits)
│  │      │   │     └────── company type (PLC, PTC, OPC, GOI, NPL, …)
│  │      │   └──────────── year of incorporation
│  │      └──────────────── state / ROC code (47 known, incl. 2026 additions)
│  └─────────────────────── industry (NIC) code: format only, never checked against a list
└────────────────────────── L = listed, U = unlisted
```

An **LLPIN** is 3 letters and 4 digits (`AAB-1234`). It encodes no state, year or type, and the page says so instead of guessing.

Each rule and code is tagged as official, seen in real CINs, from a secondary source, or conflicting between sources. Nine questions the sources don't settle are listed openly in the research doc.

## Architecture

```
src/
  domain/     pure TypeScript validator: no React, no clock, no I/O
    input/      split lines, clean up (every change recorded), find characters that look alike
    detect/     what was pasted: CIN, LLPIN, or a GSTIN/PAN/DIN by mistake
    cin/ llpin/ table-driven structure checks, then decoding
    data/       state/ROC codes and company types as data, each with its evidence level
    rules/      consistency rules (warnings only)
    issues/     typed issue taxonomy; severity fixed per code
  messages/   issue → plain-English text (the compiler makes it cover every issue code)
  features/   React UI: input, results, filters, export
```

Key decisions:

- **Validation is a pure function.** The UI only renders typed results. Lint rules stop the domain from importing React or reading the clock.
- **Unknown ≠ invalid.** A well-formed but unknown code is a warning, because MCA does add codes.
- **Nothing is silently fixed.** Look-alike letters from Cyrillic or Greek, and digits in Devanagari and other Indian scripts, are flagged with a suggestion, never converted.
- **No backend, no AI at runtime.** There is no data source to call, and checking a format must be deterministic.

## Quality

- **427 automated tests**, 98% statement coverage: the 218-case edge matrix, real CINs from the research, property-based tests (fast-check), message tests, and page tests with React Testing Library.
- **Accessibility:** an axe scan in the tests, every text element measured at 4.5:1 contrast or better, full keyboard use, and screen-reader announcements for counts and copying.
- **Layouts checked** at 360 px (phone), 768 px (tablet) and 1280 px (laptop), with no sideways scrolling.
- **Robust input:** up to 10,000 numbers per paste (beyond that you are told how many were left out). A 2 MB single line and 10,000 lines of adversarial input each finish within a time budget set in the tests.

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # all tests
npm run coverage
npm run test:matrix  # regenerate docs/TEST_MATRIX.md
npm run build        # type-check + production build
```

Every push runs type-check, lint, tests and build on GitHub Actions. A push to `main` also deploys to GitHub Pages.

**Built with** React 19, TypeScript (strict), Vite, Tailwind CSS 4, Vitest, React Testing Library, fast-check, axe-core.

## How AI was used

Built with Claude Code, one phase at a time, each reviewed before the next began: domain research, then architecture (approved before any code), then implementation, then a QA edge-case audit, then a design review. The conversation is in [`ai-chats/`](ai-chats/). It keeps every message and reply word for word; that folder's README explains what was left out and why.
