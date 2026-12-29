# CIN & LLPIN Checker

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs), one per line. For each one the page tells you:

- whether the **format** is valid and, if not, **exactly which character is wrong and what was probably meant**
- **Company or LLP**
- **Listed or unlisted**
- **State** (and Registrar of Companies)
- **Year of incorporation**
- **Company type** (public, private, OPC, government, Section 8, and so on)

**Live:** https://aryanraj1121.github.io/filesure-cin-checker/

> **Scope:** this checks the *format* of a number. It does not confirm that the company exists, is active, or that this is its current CIN. That needs the MCA's own records.

## Using it

1. Paste numbers into the box. You can paste from Excel, a PDF or an email. Spaces, lower case, hyphens, quotes and `Name, CIN` rows are cleaned up, and each card says what was cleaned.
2. Each card shows the number split into its parts. A wrong character is highlighted, with a fix such as *"Character 6 is 'O', but the industry code needs a digit here. Did you mean '0'?"*
3. Filter by **Valid / Check / Not valid**, then **Copy** (for Excel) or download a **CSV**.

The three statuses:

| Status | Meaning |
|---|---|
| **Valid format** | Every part is well-formed and every code is known. |
| **Valid format, check** | Well-formed, but something needs a human look. Examples: an unknown state or type code (MCA added five ROC codes in 2026), a listed company with a type that can't be listed, or an OPC dated before 2014. |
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

Every rule, code and its source is in **[docs/DOMAIN_RESEARCH.md](docs/DOMAIN_RESEARCH.md)**. Each one is tagged as official, observed in real CINs, secondary, or conflicting. The 9 questions the sources don't settle are listed there too.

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
  features/   React UI: input, result cards, filters, export
```

Key decisions, explained in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**:

- **Validation is a pure function.** The UI only renders typed results. Lint rules stop the domain from importing React or reading the clock.
- **Unknown ≠ invalid.** A well-formed but unknown code is a warning, because MCA does add codes.
- **Nothing is silently fixed.** Look-alike letters from Cyrillic or Greek, and digits in Devanagari and other Indian scripts, are flagged with a suggestion, never converted.
- **No backend, no AI at runtime.** There is no data source to call, and checking a format must be deterministic.

## Tests

424 automated tests, with 98.5% statement coverage:

- **[docs/TEST_MATRIX.md](docs/TEST_MATRIX.md)**: 218 edge cases (every state code, every company type, whitespace and Unicode tricks, batch input, injection and slow-input attacks), generated from the test data.
- Research fixtures (real CINs from DOMAIN_RESEARCH.md), property-based tests (fast-check), message tests, page tests with React Testing Library, and an axe accessibility scan.

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # all tests
npm run coverage
npm run test:matrix  # regenerate docs/TEST_MATRIX.md
npm run build        # type-check + production build
```

Every push runs type-check, lint, tests and build on GitHub Actions. A push to `main` also deploys to GitHub Pages.

## Built with

React 19, TypeScript (strict), Vite, Tailwind CSS 4, Vitest, React Testing Library, fast-check, axe-core.

## How AI was used

This project was built with Claude Code, steered step by step: research, then architecture, then implementation, then a QA audit. The full, unedited conversations are in [`ai-chats/`](ai-chats/).
