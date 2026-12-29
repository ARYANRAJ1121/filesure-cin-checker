# Design review: a first-time FileSure customer

This review was written **before** any design change. It is based on the running app at 1280 px (laptop), 768 px (tablet) and **360 px** (small Android phone), with the 11 built-in examples and a 60-line list. Evidence is measured in the browser, not guessed.

Audience: CAs, lawyers and business owners who paste a column from Excel and want to know which numbers are wrong and what each one means.

## Issues, by severity

### High: stops or slows the main job

| # | Area (brief §) | Issue | Evidence |
|---|---|---|---|
| H1 | Readability with 50+ records (§8) | Every card shows the full breakdown (parts strip and a six-field grid), even for valid numbers. | 60 records = a **17,745 px** page at 1280 px. Cards are 150–335 px tall. On a 360 px phone one valid card is almost a full screen. |
| H2 | Valid vs invalid (§7) | The company-type part is always drawn in **rose/red**, the same colour as "Not valid". A valid `PLC` looks like an error at a glance. The other parts use four more colours that compete with the status colours. | Seen on every valid card. |
| H3 | Mobile: is anything happening? (§3, §9) | Checking is live, with no button. On a phone the results start **below** the input and nothing on screen changes when you paste. A first-time user looks for a "Check" button that doesn't exist. | 360 px: the first result is about 700 px below the paste box. |
| H4 | Status wording (§5) | "Valid format, check" is ambiguous: is "check" a verb or a noun? The filter chip just says "Check". | Status badge and filter chip. |
| H5 | Limits of the check (§15) | The "format only, not MCA" note is small grey text in the footer, after every result. With 60 results almost nobody sees it. | Footer, 12 px, slate-500. |

### Medium: friction and polish

| # | Area | Issue | Evidence |
|---|---|---|---|
| M1 | Contrast (§11) | Line numbers and the placeholder use `slate-400` on white, about **2.6:1**, below WCAG AA's 4.5:1. axe passed only because it couldn't compute 1,800 nodes ("incomplete"), so contrast was never actually checked. | `text-slate-400` on "Line N" and the placeholder |
| M2 | Mobile input (§4, §9) | The textarea font is **14 px**. iPhones zoom the page when you focus an input under 16 px, which throws off the layout. The box is also 260 px tall on a phone, which pushes results further down. | Computed `font-size: 14px` |
| M3 | Horizontal fit at 360 px (§10) | The parts strip wraps. The 6-digit registration number drops to a second row, because each part is as wide as its caption ("INDUSTRY"). | 360 px screenshot |
| M4 | Wrong input (§6, §7) | Invalid cards still show the full field grid, dimmed, under "Read from an invalid number". That's noise next to the one thing to fix. | Line 6 example |
| M5 | LLPIN cards | "Not in an LLPIN" is repeated in four fields, which makes the card long for little information. | Line 3 example |
| M6 | Copy and export (§14) | The "Copy" and "CSV" buttons don't say what they produce. Copy actually gives a tab-separated table for Excel, which you'd never guess. It's also unclear that they export **all** results, not just the filtered ones. | Toolbar |
| M7 | Toolbar on phones (§9) | Four filter chips and two buttons wrap onto three rows. | 360 px screenshot |

### Low: consistency and finish

| # | Area | Issue |
|---|---|---|
| L1 | Typography system | Sizes are ad hoc (`text-[10px]`, `text-[11px]`, `text-[15px]`, xs, sm, base). 10 px labels are too small to read comfortably. The font stack names **Inter**, which is never loaded, so the font differs by device. |
| L2 | Looks like a template (brief: "intentional") | Default Tailwind violet-600 brand, a generic check-mark logo, a rainbow parts palette. |
| L3 | Wording | The note for an older state code says "Both are genuine", which edges toward claiming more than a format check can. |
| L4 | Keyboard (§12) | Works: all 8 controls are reachable in a logical order with a visible focus ring. Native `<details>` would keep the new details sections keyboard-accessible with no extra code. |
| L5 | Button states (§13) | Hover and focus are present. Disabled filter chips use 40% opacity only. Acceptable, but a `cursor-not-allowed` and an explanatory title would help. |

Already fine, so no change needed: purpose is clear from the heading (§1). "One per line" and the paste hint say what to paste (§2). Every error says how to fix it, with the exact character and a suggestion (§6). The tab order is logical and there are no keyboard traps (§12). Nothing scrolls sideways at 360 px (§10).

## What will be changed (highest impact first)

1. **Compact result rows (H1, M4, M5).** Each result becomes one header line (status, number, kind, line number) plus one plain-English summary: *Listed company · Maharashtra · 1973 · Public limited company*. The parts strip and field grid move into a native **Details** disclosure, open by default only for numbers that need attention.
2. **Neutral parts, colour only for problems (H2, M3).** All parts are drawn in one neutral style, so red, amber and green mean status and nothing else. Captions get a fixed small size and no longer stretch the parts.
3. **Live-result feedback under the input (H3).** "60 checked: 18 valid, 12 need review, 30 not valid", with a "See results" link on phones and tablets. It's live, so no fake Validate button is needed.
4. **Clear status names (H4).** *Valid format / Needs review / Not valid*, the same on badges and filter chips.
5. **Scope note at the top of the results (H5),** one line, plus a more readable footer.
6. **Contrast and mobile input (M1, M2):** no text below 4.5:1, and a 16 px textarea on phones with a shorter default height.
7. **Toolbar (M6, M7):** "Copy for Excel" and "Download CSV", with a caption "Exports all N results". Filters fit on one row at 360 px.
8. **Type and colour system (L1, L2, L3):** a four-step type scale (12 / 14 / 16 / 28 px) and a 4 px spacing grid in `index.css`. One deep-ink brand colour replaces template violet, plus a system font stack that matches what actually renders. Wording fix for L3.

Not changing: no new features, illustrations or animations.

## Result (measured after the changes)

| Check | Before | After |
|---|---|---|
| Page height, 60 records at 1280 px | 17,745 px | **9,036 px** (−49%) |
| Valid card height at 1280 px | 259–335 px | **75–136 px** |
| Valid card on a 360 px phone | almost a full screen | about ⅓ of a screen |
| Text below 4.5:1 contrast (all 2,689 text elements measured, oklch converted via canvas) | line numbers and placeholder at about 2.6:1 | **0** |
| axe (WCAG 2.1 AA + best practice) | 0 violations, but contrast "incomplete" | 0 violations |
| Horizontal scrolling at 360 / 768 / 1280 px | none | none |
| Textarea font on phones | 14 px (iOS zooms on focus) | 16 px |
| Tests | 424 pass | 425 pass (one UI test rewritten for the new LLPIN wording, one added) |

Verified in the browser at 360 × 780, 768 × 1024 and 1280 × 800: the empty state, the examples, Details open and closed, the "See results" link on phones, and the 2 × 2 filter grid on phones (one row from 640 px).

Fixed while verifying: the first compact version lost the LLPIN hyphen (`AAB 1234`), because CIN part-spacing was applied to LLPINs too. It also split the card header into three rows on phones. Both were fixed and re-checked.

Not done, deliberately: a Validate button, because checking is instant and the live "11 checked · 5 valid…" line under the box confirms it. No dark mode, illustrations or animation (out of scope).

## Finishing pass (before the first commit of the redesign)

A second look at the details a first-time customer notices:

- **"Line N" on each result is now a link back to the input.** It selects that line in the box, so a wrong number gets fixed where it was pasted, not hunted for in a list of 50.
- **The results have a visible "Results" heading,** with Copy for Excel and Download CSV beside it. The "both include all results" note only appears when a filter is on, since that's the only time it matters.
- **Copy failures are reported.** If the browser blocks the clipboard, the page says so and points to Download CSV. It used to fail silently.
- **Brand loose ends:** the favicon and browser theme colour were still the old violet. Now they're the ink colour.
- **The input placeholder says how many fit** ("One per line, up to 10,000").
- **A `<noscript>` message** replaces the blank page that showed without JavaScript.
- **Part labels in Details are centred under their part.**
- **The footer is titled "About this check".**

Re-verified at 360, 768 and 1280 px: no horizontal scrolling, axe reports 0 violations, the hand contrast check finds 0 text below 4.5:1, and the heading order is h1 then h2.
