# DOMAIN_RESEARCH.md — CIN & LLPIN formats

> Research for the FileSure CIN checker. Written **before any application code**, for review.
> Researched: 29 Dec 2026. Researcher: Claude (Opus 5.5) via Claude Code, steered by Aryan.

---

## 0. How to read this document

Every rule carries an **evidence level**:

| Tag | Meaning |
|---|---|
| **[OFFICIAL]** | Stated in an MCA / Government of India document (Act, Rules, Gazette notification, MCA instruction kit, PIB). |
| **[OBSERVED]** | Not found in an official text, but consistently seen in many real CINs shown by independent company-data sites. Strong evidence, but a convention, not a rule. |
| **[SECONDARY]** | Stated by professional blogs, guides or reference sites only. |
| **[CONFLICT]** | Sources disagree. The checker must handle this without claiming certainty. |
| **[ASSUMPTION]** | Our own reasoning. It must be flagged in the UI as such, or verified by a human. |

### Honest limitation of this research

- **MCA does not publish (that we could find) a single official specification of the CIN's internal structure or a master list of its codes.** Every "21-character, 6-segment" description online is secondary. The structure is still beyond reasonable doubt, because millions of real CINs follow it. It is **[OBSERVED]**, not **[OFFICIAL]**.
- Several official URLs (mca.gov.in PDFs, pib.gov.in releases) returned **HTTP 403** to automated fetching. They are listed in §11 for **manual verification in a browser**.
- While searching, results also surfaced **other candidates' public GitHub repositories for this same task**. I deliberately **did not open or use them**. Everything here comes from regulatory sources, professional references and real company records.

---

## 1. CIN structure (21 characters)

Example: `L17110MH1973PLC019786` (Reliance Industries Ltd).

| Pos | Len | Segment | Example | Char class | Evidence |
|---|---|---|---|---|---|
| 1 | 1 | Listing status | `L` | `L` or `U` | [OBSERVED] / [SECONDARY] |
| 2–6 | 5 | Industry code (NIC) | `17110` | digits | [OBSERVED] / [SECONDARY] |
| 7–8 | 2 | State / **ROC** code | `MH` | letters | [OBSERVED] (see §4, this is *not* purely a state) |
| 9–12 | 4 | Year of incorporation | `1973` | digits | [OBSERVED] / [SECONDARY] |
| 13–15 | 3 | Company category / ownership | `PLC` | letters | [OBSERVED] / [SECONDARY] |
| 16–21 | 6 | Registration number | `019786` | digits | [OBSERVED] / [SECONDARY] |

Regex for the **shape only**: `^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$`

Sources:
- Wikipedia, *Corporate Identification Number*, which names six sections in this order and cites PIB release relid=73930: https://en.wikipedia.org/wiki/Corporate_Identification_Number
- PIB release (official, 403 to fetchers, **verify manually**): https://pib.gov.in/newsite/PrintRelease.aspx?relid=73930
- Secondary explainers: https://vakilsearch.com/article/cin-number/ · https://www.taxaj.com/learn/how-to-read-certificate-of-incorporation-cin-explained/

**There is no check digit.** No source describes a checksum, and the registration number is a plain serial. So a typo in the last 6 digits produces a *structurally valid* CIN of a different (or non-existent) company. The checker **cannot** detect that, and must say so. [OBSERVED] / [ASSUMPTION, well-founded]

---

## 2. Listing status (position 1)

| Code | Meaning | Evidence |
|---|---|---|
| `L` | Listed: securities listed on a recognised stock exchange in India | [SECONDARY], consistent everywhere |
| `U` | Unlisted | [SECONDARY], consistent everywhere |

Important nuances:
- **The letter can go stale.** On delisting, the CIN changes from `L` to `U` after filings are processed (e.g. MGT-7 selecting "unlisted"). A CIN shown on an old invoice may carry an outdated status. [SECONDARY], https://groups.google.com/g/csmysore/c/LZ0ZA91BA10/m/pNGCIzDFDgAJ
- **The UI should say "Listed (per CIN)", not "Listed today".**
- Any character other than `L`/`U` → **invalid**.

---

## 3. Industry code (positions 2–6)

The 5 digits are the company's main business-activity code from the **National Industrial Classification (NIC)** published by MoSPI. [SECONDARY], with MCA's SPICe+ incorporation form using NIC 2008 5-digit codes.

### What CAN be inferred
- That the company declared *some* principal activity at the time its CIN was issued.
- For **recent** CINs (roughly 2009 onward), the code very likely comes from **NIC 2008**, so the 2-digit **division** (first 2 digits) gives a broad sector. [ASSUMPTION]

### What CANNOT be inferred (critical)
1. **The NIC version varies with the CIN's age.** Old companies carry codes from **NIC 1987 / 1998 / 2004**. The same 5 digits can mean different activities in different editions. [OBSERVED] / [ASSUMPTION]
   - Example: Reliance's `17110` dates from its textile origins (1973). Reading it with NIC 2008 tables gives the wrong industry. *(To verify against the MoSPI NIC 2008 PDF: whether 17110 exists in NIC 2008 at all. If it doesn't, a checker validating NIC against NIC 2008 would wrongly reject Reliance.)*
2. **The current business.** Companies change activity, and the CIN may not change with it.
3. **NIC 2025** (6-digit, released by MoSPI 18 Nov 2025) is **not** used in CINs so far. Secondary sources report no MCA notification adopting it as of late 2026. [SECONDARY], https://www.kanakkupillai.com/learn/nic-code-2025/

### Recommendation
- Validate **only that the field is 5 digits**. **Never** mark a CIN invalid because its NIC code is missing from a lookup table.
- Show the raw code. Optionally show "NIC 2008 division: *Manufacturing*" with a visible caveat ("industry as declared at registration; older companies use older NIC editions"), or leave it out of v1.

Official NIC sources:
- MoSPI NIC 2008 code file: https://mospi.gov.in/sites/default/files/6ec_dirEst/ec6_NIC_2008_Code.pdf
- NIC 2008 full publication (CSO), mirror: https://texprocil.org/images/circulars/NIC-2008.pdf
- MoSPI NIC 1998 page: https://mospi.gov.in/node/527

---

## 4. State / ROC code (positions 7–8): the hardest part

### 4.1 Key finding: it is a *Registrar of Companies* code, not strictly a state code

Most guides call it the "state code", but real CINs show codes that are **not states**:

| Code | Is actually | Evidence |
|---|---|---|
| `PN` | ROC **Pune** (Maharashtra) | [OBSERVED], e.g. `U72200PN2022PTC211719`, `U28170PN2024PTC232982`, and **on filesure.in itself**: https://www.filesure.in/company/zeltron-services-private-limited/U43222PN2024PTC232824 |
| `TZ` | ROC **Coimbatore** (Tamil Nadu) | [OBSERVED], e.g. `U51909TZ2022PTC039852`, `U62013TZ2024PTC030481` |

A checker that only accepts the 36 states/UTs would reject companies **that FileSure's own database holds**.

### 4.2 The 2026 ROC split: new codes

**[OFFICIAL]** MCA Notification **S.O. 4850(E), 23 Oct 2025** (Companies Act 2013 s.396) established new ROCs: Delhi-I / Delhi-II, Haryana (Chandigarh), UP-I (Kanpur) / UP-II (Noida), Mumbai-I / Mumbai-II (Navi Mumbai), Nagpur, Kolkata-I / Kolkata-II.
- Gazette text reproduced: https://ibclaw.in/establishment-of-rocs-under-companies-act-2013-mca-notification-no-so-4850e-dated-23-10-2025/
- PIB release (403 to fetchers, verify manually): https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213

The notification itself says nothing about CIN codes. The codes below are **[OBSERVED]** in 2026 CINs:

| Code | ROC | Real example | Evidence |
|---|---|---|---|
| `DC` | Delhi-II | `U49224DC2026PTC473893` | [OBSERVED] |
| `MR` | Mumbai-II (Navi Mumbai) | `U55101MR2026PTC474700` | [OBSERVED], https://www.indiafilings.com/search/utdc-private-limited-cin-U55101MR2026PTC474700 |
| `WR` | Kolkata-II | `U62090WR2026PTC292761` | [OBSERVED], https://www.indiafilings.com/search/grow-2-digital-private-limited-cin-U62090WR2026PTC292761 |
| `UW` | Uttar Pradesh-II (Noida) | `U94990UW2026NPL261937` | [SECONDARY] (single source) |
| `ME` | Nagpur | none found | [SECONDARY] only. Treat as *probably valid* |

**[CONFLICT]** Effective date: the gazette text says **1 Jan 2026**. Secondary sources say the codes appeared from **16 Feb 2026**. This doesn't matter for validation (we don't enforce date windows), but it should be noted. Source for the 16 Feb claim: https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html

**Unknown:** whether the new **Haryana** ROC got a new code (no evidence; `HR` still appears).

### 4.3 Codes that changed over time (legacy vs current)

| State | Older code | Newer code | Evidence |
|---|---|---|---|
| **Telangana** | `AP` (pre-2014) → `TG` | `TS` **and** `TG` both seen | **[CONFLICT]**. 2014: MCA recoded Telangana companies **AP→TG** (cites MCA PDF `mca.gov.in/Ministry/pdf/AP_to_TG.pdf`): https://taxguru.in/company-law/mca-cin-companies-located-telangana-state.html. May 2024: reports that CINs were updated **TS→TG**: https://www.taxscan.in/mca-portal-update-telangana-govt-orders-update-of-corporate-identification-numbers-from-ts-to-tg-uploaded/403048. Yet **2025 CINs carry `TS`**, e.g. `U72100TS2025PTC203753`, `U62099TS2025PTC199210`. **Accept both.** |
| **Odisha** | `OR` | `OD` (≈2023+) | [OBSERVED]: `U27203OR1972SGC000570` (OR), `U28259OD2023PTC042063`, `U70200OD2025PTC050940` (OD) |
| **Uttarakhand** | `UR` | `UT` (≈2024+) | [OBSERVED]: `U75132UR2002SGC026813` (UR), `U46209UT2024PTC017373`, `U21000UT2025PTC018589` (UT). Note: the ISO/vehicle code is `UK`, **not** used. |
| **Ladakh** | `JK` (pre-2019) | `LH` | [OBSERVED]: `U52100LH2020PTC011254`, and also `U74999LH2017PTC009832` (2017 year with LH, which shows **CINs are re-issued** with the year kept). Vehicle/ISO code `LA` is **not** used. |

### 4.4 Full recognised list (for the checker)

| Code | Maps to | Status | Evidence |
|---|---|---|---|
| AN | Andaman & Nicobar Islands | current | [SECONDARY] |
| AP | Andhra Pradesh | current (also pre-2014 Telangana) | [OBSERVED] |
| AR | Arunachal Pradesh | current | [SECONDARY] |
| AS | Assam | current | [SECONDARY] |
| BR | Bihar | current | [SECONDARY] |
| CH | Chandigarh | current | [SECONDARY] |
| CT | Chhattisgarh | current (**not** `CG`) | [OBSERVED] `U02692CT2006PTC018553`, `U45400CT2010PTC021814` |
| DD | Daman & Diu | current/legacy* | [SECONDARY] |
| DN | Dadra & Nagar Haveli | current/legacy* | [SECONDARY] |
| DL | Delhi (Delhi-I) | current | [OBSERVED] |
| DC | Delhi (ROC Delhi-II) | new 2026 | [OBSERVED] |
| GA | Goa | current | [SECONDARY] |
| GJ | Gujarat | current | [OBSERVED] |
| HP | Himachal Pradesh | current | [SECONDARY] |
| HR | Haryana | current | [SECONDARY] |
| JH | Jharkhand | current | [SECONDARY] |
| JK | Jammu & Kashmir (and pre-2019 Ladakh) | current | [OBSERVED] `U47990JK2026PTC020025` |
| KA | Karnataka | current | [OBSERVED] `L85110KA1981PLC013115` (Infosys) |
| KL | Kerala | current | [SECONDARY] |
| LD | Lakshadweep | current | [OBSERVED] `U05004LD1987GOI004937` |
| LH | Ladakh | current | [OBSERVED] |
| MH | Maharashtra (Mumbai-I) | current | [OBSERVED] |
| MR | Maharashtra (ROC Mumbai-II) | new 2026 | [OBSERVED] |
| ME | Maharashtra (ROC Nagpur) | new 2026 | [SECONDARY] |
| PN | Maharashtra (ROC Pune) | current | [OBSERVED] |
| ML | Meghalaya | current | [SECONDARY] |
| MN | Manipur | current | [SECONDARY] |
| MP | Madhya Pradesh | current | [SECONDARY] |
| MZ | Mizoram | current | [SECONDARY] |
| NL | Nagaland | current | [SECONDARY] |
| OR | Odisha | legacy | [OBSERVED] |
| OD | Odisha | current | [OBSERVED] |
| PB | Punjab | current | [SECONDARY] |
| PY | Puducherry | current | [SECONDARY] |
| RJ | Rajasthan | current | [SECONDARY] |
| SK | Sikkim | current | [SECONDARY] |
| TN | Tamil Nadu (Chennai) | current | [OBSERVED] |
| TZ | Tamil Nadu (ROC Coimbatore) | current | [OBSERVED] |
| TG | Telangana | current/legacy, [CONFLICT] | [OBSERVED] `L72200TG1991PLC013134` (Cyient) |
| TS | Telangana | current, [CONFLICT] | [OBSERVED] |
| TR | Tripura | current | [SECONDARY] |
| UP | Uttar Pradesh (UP-I, Kanpur) | current | [OBSERVED] |
| UW | Uttar Pradesh (ROC UP-II, Noida) | new 2026 | [SECONDARY] |
| UR | Uttarakhand | legacy | [OBSERVED] |
| UT | Uttarakhand | current | [OBSERVED] |
| WB | West Bengal (Kolkata-I) | current | [OBSERVED] |
| WR | West Bengal (ROC Kolkata-II) | new 2026 | [OBSERVED] |

\* DD/DN: the two UTs merged in 2020. Whether MCA issues a merged code is **unknown**.

**Commonly confused codes NOT observed in CINs:** `CG` (Chhattisgarh vehicle code → CINs use `CT`), `UK` (Uttarakhand ISO/vehicle → `UT`/`UR`), `LA` (Ladakh vehicle → `LH`), `TL`/`OB`, `IN`. These are treated as *unrecognised* (warning) with a "did you mean" hint. They are not hard-rejected, in line with the §4.5 policy.

### 4.5 Recommendation
- Decode by a **table with metadata**: `{code, state, roc, status: current|legacy|new-2026, evidence}`.
- **Unknown 2-letter code → "unrecognised", not "invalid".** Severity is a *warning*: "Structure OK, but 'XY' isn't a ROC code we recognise. Check for a typo." Codes keep being added (2026 proved it), so a hard reject would go stale.
- **Digits or symbols in 7–8 → invalid** (a structural error).
- Show "**State (ROC)**", e.g. "Maharashtra · ROC Pune", since that is what the code means.
- Legacy codes (`OR`, `UR`, `TG`-vs-`TS`) decode normally with a small note: "older code for Odisha".

---

## 5. Year of incorporation (positions 9–12)

- 4 digits = the calendar year the company was **originally** incorporated. [SECONDARY]
- **Kept when a CIN is re-issued** (state change, listing change, type change). [OBSERVED]: `U74999LH2017PTC009832` (Ladakh code + 2017) and `L72200TG1991PLC013134` (Telangana code + 1991) only make sense if the year was kept on re-issue.
- Lower bound: Indian company registration law dates from the **Joint Stock Companies Act, 1850**. **Years before 1850 → invalid** [ASSUMPTION, reasonable]. Years 1850–1900 are rare but real (warn-free).
- Upper bound: **year > current year → invalid** (a company cannot be incorporated in the future).
- **Do not** reject on year-vs-code combinations (e.g. `LH` + 2017, `OD` + 1972, `MR` + 2010): re-issue makes them possible. Optionally show an *info* note.

---

## 6. Company category / ownership code (positions 13–15)

Legal definitions are **[OFFICIAL]** (Companies Act, 2013). The **mapping of 3-letter codes to those categories is [OBSERVED]/[SECONDARY]**: MCA publishes no code table we could find.

| Code | Meaning | Legal basis | Can it be listed? | Evidence for code |
|---|---|---|---|---|
| `PLC` | Public limited company | s.2(71) | Yes | [OBSERVED] Reliance, Infosys |
| `PTC` | Private limited company | s.2(68) | **No** (s.2(68) bars public invitation to subscribe) | [OBSERVED] very common |
| `OPC` | One Person Company | s.2(62), new in **2013 Act** (incorporations from 1 Apr 2014) | No | [OBSERVED] / [SECONDARY] |
| `GOI` | Government company, Central Govt (Union) | s.2(45) | Yes (e.g. PSUs) | [OBSERVED] `U05004LD1987GOI004937` |
| `SGC` | Government company, State Govt | s.2(45) | Yes | [OBSERVED] `U27203OR1972SGC000570`, `U75132UR2002SGC026813` |
| `NPL` | Not-for-profit licensed, **Section 8** company (s.25 under the 1956 Act) | s.8 | No (in practice) | [OBSERVED] `U91990OR2021NPL036045`, `U92411UR2006NPL031588` |
| `FTC` | Subsidiary of a foreign company, **private** | — | No | [OBSERVED] `U74999DL2017FTC313242` |
| `FLC` | **[CONFLICT]**: "subsidiary of foreign company, **public**" *vs* "Financial Lease Company" | — | — | No verified real example found. Decode as "FLC: foreign-subsidiary public company *(meaning disputed)*" |
| `GAP` | Company limited by guarantee, **public** ("Guarantee & Association", sometimes "General Association") | s.2(21) | — | [SECONDARY], naming varies |
| `GAT` | Company limited by guarantee, **private** | s.2(21) | No | [SECONDARY] |
| `ULL` | Unlimited liability, **public** | s.2(92) | — | [SECONDARY] |
| `ULT` | Unlimited liability, **private** | s.2(92) | No | [SECONDARY] |

Legal definitions: Companies Act 2013 text (MCA): https://www.mca.gov.in/content/mca/global/en/acts-rules/ebooks/acts.html. Mirrors: https://ca2013.com.
Code-meaning sources: https://www.taxaj.com/learn/how-to-read-certificate-of-incorporation-cin-explained/ · https://learn.quicko.com/what-is-cin · https://www.bajajfinserv.in/what-is-cin

**Not CIN categories** (do not invent): "LLP" (separate LLPIN), "foreign company" with a place of business in India (gets an **FCRN**, not a CIN, see §9), "Producer company" (incorporated as a company; no verified distinct code).

### Recommendation
- **Unknown but well-formed 3-letter code → "Valid structure · unrecognised company type 'XYZ'" (warning), NOT invalid.** As the brief says, MCA may use codes we haven't documented.
- **Digits in 13–15 → invalid.**
- Show "Company type" as a plain-English label plus the raw code. Mark `FLC` with "(meaning disputed)".

### Cross-field consistency checks (warnings, never hard errors)
| Combination | Message | Why only a warning |
|---|---|---|
| `L` + `PTC`/`OPC`/`FTC`/`GAT`/`ULT` | "Private-type companies can't normally be listed. Check the first letter." | Private companies may list *debt* in limited cases; the 2021 amendment to the Specification of Definitions Rules carved some out of "listed company". [ASSUMPTION] |
| `L` + `NPL` | "Section 8 companies are not normally listed." | Very unlikely, but don't assert impossibility. |
| `OPC` + year < 2014 | "OPCs exist only from 1 April 2014." | A private company can convert *to* an OPC (Incorporation Rules r.7) and may keep its original year. [ASSUMPTION] |

---

## 7. Registration number (positions 16–21)

- 6 digits, a serial number allotted by the ROC. [SECONDARY]
- For old companies, it typically derives from the pre-CIN ROC registration number (e.g. "11-19786" → `019786`). [ASSUMPTION]
- Not globally unique on its own: uniqueness is guaranteed for the **whole** CIN only.
- `000000` → **warning** ("unusual registration number"), not invalid. [ASSUMPTION]

---

## 8. LLPIN

| Aspect | Finding | Evidence |
|---|---|---|
| Legal basis | LLP Act 2008. LLP Rules 2009 assign every LLP an **LLPIN** in one consecutive series. Later rules define "LLPIN" as "as referred to in the LLP Rules, 2009". | [OFFICIAL], https://indiankanoon.org/doc/7180886/ |
| Format | **3 uppercase letters + 4 digits**, displayed as `AAA-1234` | [SECONDARY], consistent: https://www.incorpx.io/blog/llpin-llp-identification-number · https://www.refogo.com/glossary/llpin/ |
| Length | 7 significant characters (8 with the hyphen) | [SECONDARY] |
| Is the hyphen part of the ID? | MCA master data and certificates **display** it with a hyphen. Instruction kits only say "enter a valid LLPIN" and give no pattern. | **[CONFLICT/UNKNOWN]**: treat the hyphen as **presentation**. Accept `AAA1234`, `AAA 1234`, `aaa-1234` and normalise to `AAA-1234` with a visible note. |
| What it encodes | **Nothing.** No state, year, listing or type. It's a serial. | [SECONDARY] |
| Series | Started at `AAA-0001` (2009). Later LLPINs move into `AAB-`, `AAC-`… | [SECONDARY], `0000` as digits: **warning** only |

**The UI must say this explicitly** for LLPINs: State → "Not encoded in LLPIN", Year → "Not encoded", Listed → "LLPs can't be listed". Don't leave cells blank or show "Unknown".

### FLLPIN (foreign LLPs)
- **[OFFICIAL]**: MCA LLP Form 4 instructions: *"in case body corporate is a LLP or foreign LLP, enter the LLPIN or FLLPIN respectively"*, https://www.mca.gov.in/LLP/dca/help/instructionkit/1115-Form4LLP_help.PDF
- **Format: not found in any source.** → The checker **must not** claim to validate FLLPINs. If input looks like `F` + letters/digits that isn't a CIN or LLPIN, say "This may be a foreign LLP (FLLPIN) or foreign company (FCRN) number. These aren't covered."

---

## 9. Other identifiers users will paste (recognise, don't validate)

| Input looks like | What it probably is | Checker response |
|---|---|---|
| `F` + 5 digits (e.g. `F01234`) | **FCRN**, a foreign company with a place of business in India. [SECONDARY]: https://corpintel.io/blog/llpin-cin-fcrn-identifier-differences | "Looks like a Foreign Company Registration Number (FCRN), not a CIN." |
| 15 chars `22AAAAA0000A1Z5` | GSTIN | "This is a GSTIN, not a CIN." |
| 10 chars `AAAPL1234C` | PAN | "This is a PAN, not a CIN." |
| 8 digits | DIN (director) | "Looks like a DIN (director number)." |
| 21 chars not starting with L/U | malformed CIN | Position-specific errors |

This is a small, cheap feature that saves real CA/lawyer time, and most checkers won't have it.

---

## 10. History, exceptions & syntactic vs real validation

### Historical changes found
1. **CINs are re-issued** when the listing status, state/ROC or category changes. Old documents may show a superseded CIN. The year is kept. [OBSERVED] + [SECONDARY]
2. **2014**: Telangana companies recoded `AP` → `TG`. [SECONDARY citing MCA PDF]
3. **~2022–2025**: sub-state ROC codes (`PN`, `TZ`) and renamed state codes (`OD`, `UT`, `TS`) appear in new CINs. [OBSERVED] (exact dates unknown)
4. **2024**: reported `TS` → `TG` update for Telangana, yet `TS` continues in 2025 CINs. [CONFLICT]
5. **2026**: new ROC codes `DC`, `MR`, `ME`, `UW`, `WR` after S.O. 4850(E). [OFFICIAL notification] + [OBSERVED codes]
6. **NIC editions** shifted 1987 → 1998 → 2004 → 2008. NIC 2025 is not yet used in CINs. [SECONDARY]

### Syntactic validation vs actual existence

| This checker CAN say | This checker CANNOT say |
|---|---|
| The ID is well-formed | The company exists |
| What each segment *encodes* | The company is active / struck off / under liquidation |
| That segments are internally consistent | The listing status is current |
| That a code is recognised or unrecognised | The registered office is still in that state |
| | That the CIN hasn't been superseded by a re-issued one |

Real verification requires MCA master data (https://www.mca.gov.in, *Master Data* service, login required) or a licensed data provider (such as FileSure's own records).
**UI wording rule:** use **"Valid format"**, never "Verified", "Valid company" or "Genuine". Add a one-line footer: *"Checks the format only. It doesn't confirm the company exists or is active."*

---

## 11. Open questions for the reviewer (please verify manually)

These URLs blocked automated fetching (403). Please open them in a browser:

1. **PIB on CIN structure** (would upgrade §1 to [OFFICIAL]): https://pib.gov.in/newsite/PrintRelease.aspx?relid=73930
2. **PIB on new ROCs**, to check whether CIN codes are mentioned: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213
3. **MCA AP→TG list**: http://mca.gov.in/Ministry/pdf/AP_to_TG.pdf
4. **Telangana today: TS or TG for new incorporations?** Spot-check 2–3 recent Hyderabad companies on MCA / FileSure.
5. **FLC**: find one real `FLC` CIN to settle the meaning.
6. **ME (Nagpur)**: find one real 2026 `ME` CIN.
7. **NIC 17110**: is it in NIC 2008? (Settles whether NIC-table validation would wrongly reject Reliance.)
8. **Haryana 2026 ROC**: did it get a new code?
9. **FileSure-specific**: does FileSure have a public URL pattern for looking up a CIN (for a "View on FileSure" link)?

---

## 12. Recommended validation model

### 12.1 Pipeline per line
1. **Normalise** (and *report* each change):
   Unicode NFKC (full-width → ASCII), strip zero-width chars, trim, uppercase, remove internal spaces, and remove hyphens/dots *for CINs only*. Ignore blank lines. Flag duplicates (keep, but mark "duplicate of line N").
2. **Classify**: CIN (starts L/U, ~21 chars) · LLPIN (3 letters + 4 digits, optional hyphen) · other-known (FCRN, GSTIN, PAN, DIN) · unknown.
3. **Validate structure** position by position. Collect **all** errors, not just the first.
4. **Decode** recognised segments.
5. **Consistency checks** → warnings.

### 12.2 Result statuses (three, not two)
| Status | Meaning | Example |
|---|---|---|
| ✅ **Valid format** | Structure OK, all codes recognised, no warnings | `L17110MH1973PLC019786` |
| ⚠️ **Valid format, check** | Structure OK, but unrecognised code or consistency warning | `U72200XY2020PTC123456`, `L72200MH2020PTC123456` |
| ❌ **Invalid** | Structural error | `U7220MH2020PTC123456` (20 chars) |

### 12.3 Error messages must name the position and suggest a fix
- Length: *"Has 20 characters; a CIN has 21. A digit may be missing in the industry code (positions 2–6)."* (Locate the gap by trying to align the segments.)
- Wrong class: *"Position 11 is 'O' (letter); the year needs digits. Did you mean '0'?"* **Don't auto-correct; suggest.**
- Listing: *"First character is 'X'; it must be L (listed) or U (unlisted)."*
- Year: *"Year 2031 is in the future."* / *"Year 1700 is before Indian company law (1850)."*
- Known confusions: *"'CG' is Chhattisgarh's vehicle code. CINs use 'CT'."*

### 12.4 Explicit non-rules (what we deliberately do NOT do)
- ❌ Reject on unknown NIC code
- ❌ Reject on unknown but well-formed state/ROC or category code
- ❌ Reject on year-vs-code combinations (re-issue makes them legal)
- ❌ Auto-correct O→0 or I→1 silently
- ❌ Claim existence, activity or current status

---

## 13. Test cases

### 13.1 Real CINs (must pass ✅, unless noted)
| Input | Expect |
|---|---|
| `L17110MH1973PLC019786` | ✅ Listed, Maharashtra, 1973, Public. NIC must **not** be rejected |
| `L85110KA1981PLC013115` | ✅ Listed, Karnataka, 1981, Public (Infosys) |
| `L72200TG1991PLC013134` | ✅ Telangana (TG) |
| `U72100TS2025PTC203753` | ✅ Telangana (TS) |
| `U27203OR1972SGC000570` | ✅ Odisha (legacy OR), State Govt company |
| `U70200OD2025PTC050940` | ✅ Odisha (OD) |
| `U75132UR2002SGC026813` | ✅ Uttarakhand (legacy UR) |
| `U46209UT2024PTC017373` | ✅ Uttarakhand (UT) |
| `U74999LH2017PTC009832` | ✅ Ladakh, 2017. No error despite LH predating the UT |
| `U02692CT2006PTC018553` | ✅ Chhattisgarh (CT) |
| `U05004LD1987GOI004937` | ✅ Lakshadweep, Central Govt company |
| `U43222PN2024PTC232824` | ✅ Maharashtra · ROC Pune |
| `U62013TZ2024PTC030481` | ✅ Tamil Nadu · ROC Coimbatore |
| `U55101MR2026PTC474700` | ✅ Maharashtra · ROC Mumbai-II |
| `U62090WR2026PTC292761` | ✅ West Bengal · ROC Kolkata-II |
| `U49224DC2026PTC473893` | ✅ Delhi · ROC Delhi-II |
| `U91990OR2021NPL036045` | ✅ Section 8 |
| `U74999DL2017FTC313242` | ✅ Subsidiary of foreign company (private) |

### 13.2 Normalisation (✅ with a "cleaned" note)
| Input | Expect |
|---|---|
| `l17110mh1973plc019786` | ✅ (lowercased input) |
| `  L17110MH1973PLC019786  ` | ✅ |
| `L17110 MH 1973 PLC 019786` | ✅ (spaces removed) |
| `L17110-MH-1973-PLC-019786` | ✅ (hyphens removed) |
| `Ｌ17110MH1973PLC019786` (full-width L) | ✅ (NFKC) |
| `L17110MH1973PLC019786\u200B` (zero-width) | ✅ |
| `aaa-1234`, `AAA1234`, `AAA 1234` | ✅ LLPIN → `AAA-1234` |

### 13.3 Structural errors (❌, with the exact message)
| Input | Expect |
|---|---|
| `L17110MH1973PLC01978` | ❌ 20 chars, registration number short |
| `L17110MH1973PLC0197861` | ❌ 22 chars |
| `X17110MH1973PLC019786` | ❌ pos 1 must be L/U |
| `L1711OMH1973PLC019786` | ❌ pos 6 'O' → did you mean 0? |
| `L17110M41973PLC019786` | ❌ pos 8 must be a letter |
| `L17110MH19A3PLC019786` | ❌ year has a letter |
| `L17110MH2031PLC019786` | ❌ future year |
| `L17110MH1700PLC019786` | ❌ year before 1850 |
| `L17110MH1973P1C019786` | ❌ pos 14 must be a letter |
| `L17110MH1973PLC0197A6` | ❌ registration number has a letter |
| `AA-1234`, `AAAA-1234`, `AAA-123`, `AAA-12345`, `123-ABCD` | ❌ LLPIN shape errors |
| `L17110MH1973PLC01978@` | ❌ illegal character |

### 13.4 Warnings (⚠️, structurally valid)
| Input | Expect |
|---|---|
| `U72200XY2020PTC123456` | ⚠️ unrecognised ROC code 'XY' |
| `U72200CG2020PTC123456` | ⚠️ 'CG': did you mean CT (Chhattisgarh)? |
| `U72200UK2020PTC123456` | ⚠️ 'UK': did you mean UT/UR (Uttarakhand)? |
| `U72200LA2020PTC123456` | ⚠️ 'LA': did you mean LH (Ladakh)? |
| `U72200MH2020XYZ123456` | ⚠️ unrecognised company type 'XYZ' |
| `L72200MH2020PTC123456` | ⚠️ listed + private |
| `L72200MH2020OPC123456` | ⚠️ listed + OPC |
| `U72200MH2010OPC123456` | ⚠️ OPC before 2014 |
| `U72200MH2020FLC123456` | ⚠️ FLC meaning disputed (info) |
| `U72200MH2020PTC000000` | ⚠️ unusual registration number |

### 13.5 Other identifiers & junk
| Input | Expect |
|---|---|
| `F01234` | ℹ️ looks like an FCRN |
| `27AAACR5055K1ZX` | ℹ️ looks like a GSTIN |
| `AAACR5055K` | ℹ️ looks like a PAN |
| `00012345` | ℹ️ looks like a DIN |
| `hello`, `12345`, `🙂` | ❌ not a recognisable identifier |

### 13.6 Batch behaviour
| Input | Expect |
|---|---|
| empty / only whitespace | friendly empty state, no errors |
| blank lines between IDs | ignored |
| the same CIN twice | both shown, second marked "duplicate of line N" |
| comma- or tab-separated on one line | split, with a note |
| 10,000 lines | stays responsive. Summary counts; virtualised or paged rendering |
| one 5,000-char line | rejected gracefully ("too long to be an identifier") |
| CSV with header `CIN,Name` | header ignored; CIN column extracted, or a clear message |

---

## 14. Summary of decisions for review

1. Treat positions 7–8 as a **ROC code** (table of 47 codes with metadata), not as "state".
2. **Three statuses**: Valid / Valid-with-warnings / Invalid. Unknown codes **warn**, they don't reject.
3. **Never validate NIC** against a table. Show the raw code (optional division with caveat).
4. **Position-precise errors with suggestions**, no silent auto-correction.
5. LLPIN hyphen = presentation. Explicitly say what an LLPIN does **not** encode.
6. Recognise FCRN/GSTIN/PAN/DIN and say what they are.
7. Wording: "Valid **format**", never "verified".
