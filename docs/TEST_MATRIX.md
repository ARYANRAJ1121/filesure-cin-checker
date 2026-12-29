# Edge-case test matrix

> **Generated** from `src/test/edgeCases/*.ts` by `npm run test:matrix`. Do not edit by hand:
> `src/test/edgeCases/edgeCases.test.ts` fails when this file is out of date.

Every row is an automated test. Reference year: **2026** (injected, so results don't change with the clock).
For each single-input row the test asserts: (1) validity status, (2) identifier kind, (3) decoded fields,
(4) the exact set of issue codes plus, where given, the exact position and suggestion, and (5) the original input is kept unchanged.
Row I21 then pastes all 185 single-line inputs as one batch and checks each line gives the same result as on its own.

**Decoded** shows `listing · state · year · type`. `XY?` = well-formed but unrecognised code. `–` = segment unreadable. `—` = nothing decoded.
In **Input**, a space is shown as `␠` and any non-ASCII character as `\u{…}`, so look-alike letters can't hide.

| Category | Rows |
|---|---|
| A. CIN length, whitespace and invisible characters | 23 |
| B. CIN listing status (character 1) | 10 |
| C. CIN industry code (characters 2–6) | 8 |
| D. State / ROC code (characters 7–8) | 56 |
| E. Year of incorporation (characters 9–12) | 14 |
| F. Company type (characters 13–15) | 31 |
| G. Registration number (characters 16–21) | 8 |
| H. LLPIN | 24 |
| I. Batch processing | 21 |
| J. Security and robustness | 14 |
| J. Timed robustness | 9 |
| **Total** | **218** |

## A. CIN length, whitespace and invisible characters

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| A01 | Empty string | (empty) | UNKNOWN | **invalid** | — | `EMPTY` |  |
| A02 | One character | `L` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` |  |
| A03 | 20 characters (last digit missing) | `L17110MH1973PLC01978` | CIN | **invalid** | — | `CIN_LENGTH` {"actual":20} | No decoded fields: with a character missing, positions can’t be trusted. |
| A04 | 22 characters (extra digit) | `L17110MH1973PLC0197860` | CIN | **invalid** | — | `CIN_LENGTH` {"actual":22} |  |
| A05 | Extremely long line (1,050 chars) | `L17110MH1973PLC019786L17110MH1973PLC0197… (1,050 chars)` | UNKNOWN | **invalid** | — | `TOO_LONG` {"length":1050} | Rejected before any processing (raw cap 1,000). |
| A06 | Long after clean-up (102 chars) | `A1A1A1A1A1A1A1A1A1A1A1A1A1A1A1A1A1A1A1A1… (102 chars)` | UNKNOWN | **invalid** | — | `TOO_LONG` {"length":102} |  |
| A07 | Leading and trailing spaces | `␠␠␠L17110MH1973PLC019786␠␠␠` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A08 | 600 spaces of padding | `␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠␠… (621 chars)` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — | Regression: was TOO_LONG because length was judged before trimming. |
| A09 | Spaces between segments | `L␠17110␠MH␠1973␠PLC␠019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A10 | Space inside a segment | `L171␠10MH1973PLC019786` | CIN | warning (check) | L · MH Maharashtra · 1973 · PLC | `SEPARATOR_MISPLACED` {"after":[4]} | Still decoded, but flagged: a break inside a segment can mean a badly copied number. |
| A11 | Tab between segments | `L17110\u{9}MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A12 | Newline inside (single check) | `L17110\u{A}MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — | In a pasted list a newline starts a new line instead (see I20). |
| A13 | Non-breaking spaces around | `\u{A0}L17110MH1973PLC019786\u{A0}` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A14 | Em space and ideographic space | `L17110\u{2003}MH1973\u{3000}PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A15 | Zero-width space inside a segment | `L1711\u{200B}0MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — | Invisible characters are removed (and reported), not treated as separators. |
| A16 | Zero-width joiner and LTR mark | `L17110MH\u{200D}1973\u{200E}PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A17 | Byte order mark at start | `\u{FEFF}L17110MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A18 | Only invisible characters | `\u{200B}\u{FEFF}\u{200B}` | UNKNOWN | **invalid** | — | `EMPTY` |  |
| A19 | Full-width characters | `\u{FF2C}\u{FF11}\u{FF17}\u{FF11}\u{FF11}… (21 chars)` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — | Unicode NFKC folds full-width to ASCII. Reported to the user. |
| A20 | Trailing full stop from a sentence | `L17110MH1973PLC019786.` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A21 | Wrapped in double quotes (CSV) | `"L17110MH1973PLC019786"` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — | Regression: was “not an identifier”. |
| A22 | Wrapped in curly quotes | `\u{201C}L17110MH1973PLC019786\u{201D}` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| A23 | One unmatched quote | `"L17110MH1973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` `ILLEGAL_CHARACTER` {"position":1,"found":"\""} | Only a matching pair is removed. A lone quote is the user’s to fix. |

## B. CIN listing status (character 1)

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| B01 | L (listed) | `L17110MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| B02 | U (unlisted) | `U43222PN2024PTC232824` | CIN | valid | U · PN Maharashtra · 2024 · PTC | — |  |
| B03 | Lower-case l | `l17110mh1973plc019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| B04 | Lower-case u | `u43222pn2024ptc232824` | CIN | valid | U · PN Maharashtra · 2024 · PTC | — |  |
| B05 | Unsupported letter A | `A17110MH1973PLC019786` | CIN | **invalid** | A? · MH Maharashtra · 1973 · PLC | `LISTING_INVALID` |  |
| B06 | Unsupported letter X | `X17110MH1973PLC019786` | CIN | **invalid** | X? · MH Maharashtra · 1973 · PLC | `LISTING_INVALID` |  |
| B07 | Digit 1 (typed for l) | `117110MH1973PLC019786` | CIN | **invalid** | – · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":1,"suggestion":"L"} | Regression: suggested “I”, which is not a listing code. |
| B08 | Digit 0 | `017110MH1973PLC019786` | CIN | **invalid** | – · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":1,"suggestion":null} | No suggestion: neither O nor D is a listing code. |
| B09 | Special character @ | `@17110MH1973PLC019786` | CIN | **invalid** | – · MH Maharashtra · 1973 · PLC | `ILLEGAL_CHARACTER` {"position":1} | Regression: was “not an identifier”. Now recognised by its CIN shape. |
| B10 | Listing letter missing | `17110MH1973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` {"actual":20} |  |

## C. CIN industry code (characters 2–6)

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| C01 | Five digits | `L17110MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| C02 | Four digits | `L1711MH1973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` {"actual":20,"hints":[{"segment":"industry","actual":4,"expected":5}]} |  |
| C03 | Six digits | `L171100MH1973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` {"actual":22,"hints":[{"segment":"industry","actual":6,"expected":5}]} |  |
| C04 | All letters | `LABCDEMH1973PLC019786` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":2,"segment":"industry","expected":"digit"} | Regression: was “not an identifier”. |
| C05 | Mixed letters and digits | `L17A10MH1973PLC019786` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":4,"suggestion":null} |  |
| C06 | Letter O for zero | `L1711OMH1973PLC019786` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":6,"found":"O","suggestion":"0"} |  |
| C07 | Old placeholder code 99999 (real, 1863) | `L99999MH1863PLC000002` | CIN | valid | L · MH Maharashtra · 1863 · PLC | — | Bombay Burmah Trading Corp. Industry codes are never checked against a NIC table. |
| C08 | 00000 | `U00000MH2020PTC123456` | CIN | valid | U · MH Maharashtra · 2020 · PTC | — | Format is valid. CINs use NIC 1987/1998/2004/2008 codes, so no list can rule a code out. |

## D. State / ROC code (characters 7–8)

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| D01 | AN: Andaman and Nicobar Islands | `U72200AN2020PTC123456` | CIN | valid | U · AN Andaman and Nicobar Islands · 2020 · PTC | — |  |
| D02 | AP: Andhra Pradesh | `U72200AP2020PTC123456` | CIN | valid | U · AP Andhra Pradesh · 2020 · PTC | — |  |
| D03 | AR: Arunachal Pradesh | `U72200AR2020PTC123456` | CIN | valid | U · AR Arunachal Pradesh · 2020 · PTC | — |  |
| D04 | AS: Assam | `U72200AS2020PTC123456` | CIN | valid | U · AS Assam · 2020 · PTC | — |  |
| D05 | BR: Bihar | `U72200BR2020PTC123456` | CIN | valid | U · BR Bihar · 2020 · PTC | — |  |
| D06 | CH: Chandigarh | `U72200CH2020PTC123456` | CIN | valid | U · CH Chandigarh · 2020 · PTC | — |  |
| D07 | CT: Chhattisgarh | `U72200CT2020PTC123456` | CIN | valid | U · CT Chhattisgarh · 2020 · PTC | — |  |
| D08 | DD: Daman and Diu | `U72200DD2020PTC123456` | CIN | valid | U · DD Daman and Diu · 2020 · PTC | — |  |
| D09 | DN: Dadra and Nagar Haveli | `U72200DN2020PTC123456` | CIN | valid | U · DN Dadra and Nagar Haveli · 2020 · PTC | — |  |
| D10 | DL: Delhi | `U72200DL2020PTC123456` | CIN | valid | U · DL Delhi · 2020 · PTC | — |  |
| D11 | DC: Delhi | `U72200DC2020PTC123456` | CIN | valid | U · DC Delhi · 2020 · PTC | — |  |
| D12 | GA: Goa | `U72200GA2020PTC123456` | CIN | valid | U · GA Goa · 2020 · PTC | — |  |
| D13 | GJ: Gujarat | `U72200GJ2020PTC123456` | CIN | valid | U · GJ Gujarat · 2020 · PTC | — |  |
| D14 | HP: Himachal Pradesh | `U72200HP2020PTC123456` | CIN | valid | U · HP Himachal Pradesh · 2020 · PTC | — |  |
| D15 | HR: Haryana | `U72200HR2020PTC123456` | CIN | valid | U · HR Haryana · 2020 · PTC | — |  |
| D16 | JH: Jharkhand | `U72200JH2020PTC123456` | CIN | valid | U · JH Jharkhand · 2020 · PTC | — |  |
| D17 | JK: Jammu and Kashmir | `U72200JK2020PTC123456` | CIN | valid | U · JK Jammu and Kashmir · 2020 · PTC | — |  |
| D18 | KA: Karnataka | `U72200KA2020PTC123456` | CIN | valid | U · KA Karnataka · 2020 · PTC | — |  |
| D19 | KL: Kerala | `U72200KL2020PTC123456` | CIN | valid | U · KL Kerala · 2020 · PTC | — |  |
| D20 | LD: Lakshadweep | `U72200LD2020PTC123456` | CIN | valid | U · LD Lakshadweep · 2020 · PTC | — |  |
| D21 | LH: Ladakh | `U72200LH2020PTC123456` | CIN | valid | U · LH Ladakh · 2020 · PTC | — |  |
| D22 | MH: Maharashtra | `U72200MH2020PTC123456` | CIN | valid | U · MH Maharashtra · 2020 · PTC | — |  |
| D23 | MR: Maharashtra | `U72200MR2020PTC123456` | CIN | valid | U · MR Maharashtra · 2020 · PTC | — |  |
| D24 | ME: Maharashtra | `U72200ME2020PTC123456` | CIN | valid | U · ME Maharashtra · 2020 · PTC | — |  |
| D25 | PN: Maharashtra | `U72200PN2020PTC123456` | CIN | valid | U · PN Maharashtra · 2020 · PTC | — |  |
| D26 | ML: Meghalaya | `U72200ML2020PTC123456` | CIN | valid | U · ML Meghalaya · 2020 · PTC | — |  |
| D27 | MN: Manipur | `U72200MN2020PTC123456` | CIN | valid | U · MN Manipur · 2020 · PTC | — |  |
| D28 | MP: Madhya Pradesh | `U72200MP2020PTC123456` | CIN | valid | U · MP Madhya Pradesh · 2020 · PTC | — |  |
| D29 | MZ: Mizoram | `U72200MZ2020PTC123456` | CIN | valid | U · MZ Mizoram · 2020 · PTC | — |  |
| D30 | NL: Nagaland | `U72200NL2020PTC123456` | CIN | valid | U · NL Nagaland · 2020 · PTC | — |  |
| D31 | OR: Odisha (older code) | `U72200OR2020PTC123456` | CIN | valid | U · OR Odisha · 2020 · PTC | `LEGACY_ROC_CODE` |  |
| D32 | OD: Odisha | `U72200OD2020PTC123456` | CIN | valid | U · OD Odisha · 2020 · PTC | — |  |
| D33 | PB: Punjab | `U72200PB2020PTC123456` | CIN | valid | U · PB Punjab · 2020 · PTC | — |  |
| D34 | PY: Puducherry | `U72200PY2020PTC123456` | CIN | valid | U · PY Puducherry · 2020 · PTC | — |  |
| D35 | RJ: Rajasthan | `U72200RJ2020PTC123456` | CIN | valid | U · RJ Rajasthan · 2020 · PTC | — |  |
| D36 | SK: Sikkim | `U72200SK2020PTC123456` | CIN | valid | U · SK Sikkim · 2020 · PTC | — |  |
| D37 | TN: Tamil Nadu | `U72200TN2020PTC123456` | CIN | valid | U · TN Tamil Nadu · 2020 · PTC | — |  |
| D38 | TZ: Tamil Nadu | `U72200TZ2020PTC123456` | CIN | valid | U · TZ Tamil Nadu · 2020 · PTC | — |  |
| D39 | TG: Telangana | `U72200TG2020PTC123456` | CIN | valid | U · TG Telangana · 2020 · PTC | — |  |
| D40 | TS: Telangana | `U72200TS2020PTC123456` | CIN | valid | U · TS Telangana · 2020 · PTC | — |  |
| D41 | TR: Tripura | `U72200TR2020PTC123456` | CIN | valid | U · TR Tripura · 2020 · PTC | — |  |
| D42 | UP: Uttar Pradesh | `U72200UP2020PTC123456` | CIN | valid | U · UP Uttar Pradesh · 2020 · PTC | — |  |
| D43 | UW: Uttar Pradesh | `U72200UW2020PTC123456` | CIN | valid | U · UW Uttar Pradesh · 2020 · PTC | — |  |
| D44 | UR: Uttarakhand (older code) | `U72200UR2020PTC123456` | CIN | valid | U · UR Uttarakhand · 2020 · PTC | `LEGACY_ROC_CODE` |  |
| D45 | UT: Uttarakhand | `U72200UT2020PTC123456` | CIN | valid | U · UT Uttarakhand · 2020 · PTC | — |  |
| D46 | WB: West Bengal | `U72200WB2020PTC123456` | CIN | valid | U · WB West Bengal · 2020 · PTC | — |  |
| D47 | WR: West Bengal | `U72200WR2020PTC123456` | CIN | valid | U · WR West Bengal · 2020 · PTC | — |  |
| D48 | Unknown code XY | `U72200XY2020PTC123456` | CIN | warning (check) | U · XY? · 2020 · PTC | `ROC_UNRECOGNISED` | Unknown ≠ invalid: MCA adds ROC codes (5 new in 2026), so this is a warning. |
| D49 | CG (vehicle code, CIN uses CT) | `U72200CG2020PTC123456` | CIN | warning (check) | U · CG? · 2020 · PTC | `ROC_UNRECOGNISED` {"found":"CG"} |  |
| D50 | UK (vehicle code, CIN uses UT/UR) | `U72200UK2020PTC123456` | CIN | warning (check) | U · UK? · 2020 · PTC | `ROC_UNRECOGNISED` |  |
| D51 | LA (Ladakh is LH) | `U72200LA2020PTC123456` | CIN | warning (check) | U · LA? · 2020 · PTC | `ROC_UNRECOGNISED` |  |
| D52 | Lower-case mh | `U72200mh2020PTC123456` | CIN | valid | U · MH Maharashtra · 2020 · PTC | — |  |
| D53 | Digits 12 | `U72200122020PTC123456` | CIN | **invalid** | U · – · 2020 · PTC | `CHAR_CLASS` {"position":7,"suggestion":null} | No guess: no letter pair from 1/2 is a known code. |
| D54 | Zero for O in OD | `U722000D2020PTC123456` | CIN | **invalid** | U · – · 2020 · PTC | `CHAR_CLASS` {"position":7,"found":"0","suggestion":"O"} |  |
| D55 | 5 for S in TS | `U72200T52020PTC123456` | CIN | **invalid** | U · – · 2020 · PTC | `CHAR_CLASS` {"position":8,"found":"5","suggestion":"S"} |  |
| D56 | 2026 code with an old year (re-issued CIN) | `U72200DC1995PTC123456` | CIN | valid | U · DC Delhi · 1995 · PTC | — | A CIN re-issued after an ROC change keeps the original year. |

## E. Year of incorporation (characters 9–12)

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| E01 | Normal year | `L17110MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| E02 | Letter in year | `L17110MH19A3PLC019786` | CIN | **invalid** | L · MH Maharashtra · – · PLC | `CHAR_CLASS` {"position":11,"segment":"year"} |  |
| E03 | Three-digit year | `L17110MH973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` {"hints":[{"segment":"year","actual":3,"expected":4}]} |  |
| E04 | Five-digit year | `L17110MH19735PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` {"hints":[{"segment":"year","actual":5,"expected":4}]} |  |
| E05 | Year 0000 | `L17110MH0000PLC019786` | CIN | **invalid** | L · MH Maharashtra · 0 · PLC | `YEAR_TOO_EARLY` |  |
| E06 | Next year (2027) | `U72200MH2027PTC123456` | CIN | **invalid** | U · MH Maharashtra · 2027 · PTC | `YEAR_IN_FUTURE` {"year":2027,"referenceYear":2026} |  |
| E07 | This year (2026) | `U72200MH2026PTC123456` | CIN | valid | U · MH Maharashtra · 2026 · PTC | — |  |
| E08 | Year 9999 | `U72200MH9999PTC123456` | CIN | **invalid** | U · MH Maharashtra · 9999 · PTC | `YEAR_IN_FUTURE` |  |
| E09 | 1849 (before the first registration law) | `L17110MH1849PLC019786` | CIN | **invalid** | L · MH Maharashtra · 1849 · PLC | `YEAR_TOO_EARLY` | Joint Stock Companies Act 1850 was the first Indian registration law (ICSI). See report. |
| E10 | 1850 (boundary) | `L17110MH1850PLC019786` | CIN | valid | L · MH Maharashtra · 1850 · PLC | — |  |
| E11 | 1863 (real: Bombay Burmah) | `L99999MH1863PLC000002` | CIN | valid | L · MH Maharashtra · 1863 · PLC | — | Proves old years must not be rejected. |
| E12 | OPC in 2013 (before OPCs existed) | `U72200MH2013OPC123456` | CIN | warning (check) | U · MH Maharashtra · 2013 · OPC | `OPC_BEFORE_2014` | Warning, not error: the rule is from the 2013 Act’s start date, not a format rule. |
| E13 | OPC in 2014 (boundary) | `U72200MH2014OPC123456` | CIN | valid | U · MH Maharashtra · 2014 · OPC | — |  |
| E14 | Pune code with a 1973 year (re-issued CIN) | `U17110PN1973PTC019786` | CIN | valid | U · PN Maharashtra · 1973 · PTC | — | ROC Pune is newer than 1973, but re-issued CINs keep their year. |

## F. Company type (characters 13–15)

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| F01 | PLC, unlisted | `U72200MH2020PLC123456` | CIN | valid | U · MH Maharashtra · 2020 · PLC | — |  |
| F02 | PLC, listed | `L72200MH2020PLC123456` | CIN | valid | L · MH Maharashtra · 2020 · PLC | — |  |
| F03 | PTC, unlisted | `U72200MH2020PTC123456` | CIN | valid | U · MH Maharashtra · 2020 · PTC | — |  |
| F04 | PTC, listed | `L72200MH2020PTC123456` | CIN | warning (check) | L · MH Maharashtra · 2020 · PTC | `LISTED_TYPE_MISMATCH` | This type can’t be listed, so L is suspicious (warning). |
| F05 | OPC, unlisted | `U72200MH2020OPC123456` | CIN | valid | U · MH Maharashtra · 2020 · OPC | — |  |
| F06 | OPC, listed | `L72200MH2020OPC123456` | CIN | warning (check) | L · MH Maharashtra · 2020 · OPC | `LISTED_TYPE_MISMATCH` | This type can’t be listed, so L is suspicious (warning). |
| F07 | GOI, unlisted | `U72200MH2020GOI123456` | CIN | valid | U · MH Maharashtra · 2020 · GOI | — |  |
| F08 | GOI, listed | `L72200MH2020GOI123456` | CIN | valid | L · MH Maharashtra · 2020 · GOI | — |  |
| F09 | SGC, unlisted | `U72200MH2020SGC123456` | CIN | valid | U · MH Maharashtra · 2020 · SGC | — |  |
| F10 | SGC, listed | `L72200MH2020SGC123456` | CIN | valid | L · MH Maharashtra · 2020 · SGC | — |  |
| F11 | NPL, unlisted | `U72200MH2020NPL123456` | CIN | valid | U · MH Maharashtra · 2020 · NPL | — |  |
| F12 | NPL, listed | `L72200MH2020NPL123456` | CIN | warning (check) | L · MH Maharashtra · 2020 · NPL | `LISTED_TYPE_MISMATCH` | This type can’t be listed, so L is suspicious (warning). |
| F13 | FTC, unlisted | `U72200MH2020FTC123456` | CIN | valid | U · MH Maharashtra · 2020 · FTC | — |  |
| F14 | FTC, listed | `L72200MH2020FTC123456` | CIN | warning (check) | L · MH Maharashtra · 2020 · FTC | `LISTED_TYPE_MISMATCH` | This type can’t be listed, so L is suspicious (warning). |
| F15 | FLC, unlisted | `U72200MH2020FLC123456` | CIN | valid | U · MH Maharashtra · 2020 · FLC | `DISPUTED_TYPE_CODE` |  |
| F16 | FLC, listed | `L72200MH2020FLC123456` | CIN | valid | L · MH Maharashtra · 2020 · FLC | `DISPUTED_TYPE_CODE` |  |
| F17 | GAP, unlisted | `U72200MH2020GAP123456` | CIN | valid | U · MH Maharashtra · 2020 · GAP | — |  |
| F18 | GAP, listed | `L72200MH2020GAP123456` | CIN | valid | L · MH Maharashtra · 2020 · GAP | — |  |
| F19 | GAT, unlisted | `U72200MH2020GAT123456` | CIN | valid | U · MH Maharashtra · 2020 · GAT | — |  |
| F20 | GAT, listed | `L72200MH2020GAT123456` | CIN | warning (check) | L · MH Maharashtra · 2020 · GAT | `LISTED_TYPE_MISMATCH` | This type can’t be listed, so L is suspicious (warning). |
| F21 | ULL, unlisted | `U72200MH2020ULL123456` | CIN | valid | U · MH Maharashtra · 2020 · ULL | — |  |
| F22 | ULL, listed | `L72200MH2020ULL123456` | CIN | valid | L · MH Maharashtra · 2020 · ULL | — |  |
| F23 | ULT, unlisted | `U72200MH2020ULT123456` | CIN | valid | U · MH Maharashtra · 2020 · ULT | — |  |
| F24 | ULT, listed | `L72200MH2020ULT123456` | CIN | warning (check) | L · MH Maharashtra · 2020 · ULT | `LISTED_TYPE_MISMATCH` | This type can’t be listed, so L is suspicious (warning). |
| F25 | Unknown letters ABC | `U72200MH2020ABC123456` | CIN | warning (check) | U · MH Maharashtra · 2020 · ABC? | `TYPE_UNRECOGNISED` | Well-formed but unknown: warning, never “invalid”. |
| F26 | Digits 123 | `U72200MH2020123123456` | CIN | **invalid** | U · MH Maharashtra · 2020 · – | `CHAR_CLASS` {"position":13,"suggestion":null} |  |
| F27 | P1C (1 typed for L) | `L17110MH1973P1C019786` | CIN | **invalid** | L · MH Maharashtra · 1973 · – | `CHAR_CLASS` {"position":14,"suggestion":"L"} | Regression: suggested “I” (PIC isn’t a type). |
| F28 | 0PC (zero typed for O) | `U72200MH20200PC123456` | CIN | **invalid** | U · MH Maharashtra · 2020 · – | `CHAR_CLASS` {"position":13,"suggestion":"O"} |  |
| F29 | Lower-case ptc | `u72200mh2020ptc123456` | CIN | valid | U · MH Maharashtra · 2020 · PTC | — |  |
| F30 | Government company (real: ONGC) | `L74899DL1993GOI054155` | CIN | valid | L · DL Delhi · 1993 · GOI | — |  |
| F31 | Government company in a UT (real) | `U05004LD1987GOI004937` | CIN | valid | U · LD Lakshadweep · 1987 · GOI | — |  |

## G. Registration number (characters 16–21)

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| G01 | Six digits | `L17110MH1973PLC019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — |  |
| G02 | Five digits | `L17110MH1973PLC01978` | CIN | **invalid** | — | `CIN_LENGTH` {"hints":[{"segment":"registration","actual":5,"expected":6}]} |  |
| G03 | Seven digits | `L17110MH1973PLC0197861` | CIN | **invalid** | — | `CIN_LENGTH` {"hints":[{"segment":"registration","actual":7,"expected":6}]} |  |
| G04 | All letters | `L17110MH1973PLCABCDEF` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":16,"segment":"registration"} |  |
| G05 | Letter O for zero | `L17110MH1973PLCO19786` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `CHAR_CLASS` {"position":16,"suggestion":"0"} |  |
| G06 | All zeros | `U72200MH2020PTC000000` | CIN | warning (check) | U · MH Maharashtra · 2020 · PTC | `REGISTRATION_ALL_ZEROS` |  |
| G07 | 000001 | `U72200MH2020PTC000001` | CIN | valid | U · MH Maharashtra · 2020 · PTC | — |  |
| G08 | Special character # | `L17110MH1973PLC0197#6` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `ILLEGAL_CHARACTER` {"position":20,"found":"#"} |  |

## H. LLPIN

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| H01 | Correct format | `AAB-1234` | LLPIN | valid | LLP AAB-1234 | — |  |
| H02 | Without hyphen | `AAB1234` | LLPIN | valid | LLP AAB-1234 | — |  |
| H03 | Lower case | `aab-1234` | LLPIN | valid | LLP AAB-1234 | — |  |
| H04 | Leading and trailing spaces | `␠␠AAB-1234\u{9}` | LLPIN | valid | LLP AAB-1234 | — |  |
| H05 | Space instead of hyphen | `AAB␠1234` | LLPIN | valid | LLP AAB-1234 | — |  |
| H06 | Three digits | `AAB-123` | LLPIN | **invalid** | — | `LLPIN_LENGTH` {"letters":3,"digits":3} |  |
| H07 | Five digits | `AAB-12345` | LLPIN | **invalid** | — | `LLPIN_LENGTH` {"letters":3,"digits":5} |  |
| H08 | Two letters | `AA-1234` | LLPIN | **invalid** | — | `LLPIN_LENGTH` {"letters":2,"digits":4} |  |
| H09 | Letters missing | `-1234` | LLPIN | **invalid** | — | `LLPIN_LENGTH` {"letters":0,"digits":4} | Regression: was “not an identifier”. |
| H10 | Digits missing | `AAB-` | LLPIN | **invalid** | — | `LLPIN_LENGTH` {"letters":3,"digits":0} | Regression: was “not an identifier”. |
| H11 | Underscore as separator | `AAB_1234` | LLPIN | valid | LLP AAB-1234 | — | At the right place, any one separator is presentation. The change is reported. |
| H12 | Full stop as separator | `AAB.1234` | LLPIN | valid | LLP AAB-1234 | — |  |
| H13 | Double hyphen | `AAB--1234` | LLPIN | warning (check) | LLP AAB-1234 | `SEPARATOR_MISPLACED` | Regression: was silently valid. |
| H14 | Hyphens between every letter | `A-A-B-1234` | LLPIN | warning (check) | LLP AAB-1234 | `SEPARATOR_MISPLACED` {"after":[1,2]} |  |
| H15 | Hyphen in the wrong place | `AA-B1234` | LLPIN | warning (check) | LLP AAB-1234 | `SEPARATOR_MISPLACED` {"after":[2]} |  |
| H16 | All digits, hyphenated | `123-4567` | LLPIN | **invalid** | — | `CHAR_CLASS` {"position":1,"segment":"llpinLetters"} |  |
| H17 | All digits, no hyphen | `1234567` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` | Seven bare digits could be anything (a phone number), so not guessed to be an LLPIN. |
| H18 | All letters, hyphenated | `ABC-DEFG` | LLPIN | **invalid** | — | `CHAR_CLASS` {"position":4,"segment":"llpinDigits"} |  |
| H19 | All letters, no hyphen | `AABCDEF` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` |  |
| H20 | Cyrillic look-alikes | `\u{410}\u{410}\u{412}-1234` | LLPIN | **invalid** | — | `HOMOGLYPH` {"position":1,"looksLike":"A","script":"Cyrillic"} | Looks exactly like AAB-1234. Never silently converted. |
| H21 | Greek look-alikes | `\u{391}\u{391}\u{392}-1234` | LLPIN | **invalid** | — | `HOMOGLYPH` {"script":"Greek"} |  |
| H22 | Letter O for zero | `AAB-123O` | LLPIN | **invalid** | — | `CHAR_CLASS` {"position":7,"suggestion":"0"} |  |
| H23 | Digit in the letters | `A1B-1234` | LLPIN | **invalid** | — | `CHAR_CLASS` {"position":2,"segment":"llpinLetters","suggestion":"I"} |  |
| H24 | 0000 | `AAB-0000` | LLPIN | warning (check) | LLP AAB-0000 | `LLPIN_ALL_ZEROS` |  |

## I. Batch processing

| ID | Case | Pasted | Expected summary | Note |
|---|---|---|---|---|
| I01 | One valid CIN | L17110MH1973PLC019786 | total 1 · valid 1 · cins 1 |  |
| I02 | One valid LLPIN | AAB-1234 | total 1 · valid 1 · llpins 1 |  |
| I03 | Mixed CINs and LLPINs | 3 CINs + 2 LLPINs, interleaved | total 5 · valid 5 · cins 3 · llpins 2 · other 0 |  |
| I04 | Exact duplicates | the same CIN 3 times | total 3 · valid 3 · duplicates 2 | Repeats are kept and marked “Same as line 1”, not dropped. |
| I05 | Duplicates with different casing and spacing | R, r (lower case), " L17110-MH-1973-PLC-019786 " | total 3 · valid 3 · duplicates 2 | Compared after clean-up. |
| I06 | Empty lines between entries | R, blank, LLPIN, blank, U | total 3 · valid 3 · blankLinesIgnored 2 |  |
| I07 | Many consecutive empty lines | R, 10 blank lines (spaces, tabs, zero-width), U | total 2 · valid 2 · blankLinesIgnored 10 |  |
| I08 | Blank input | (empty) | total 0 · blankLinesIgnored 0 |  |
| I09 | Only whitespace | spaces, tabs and newlines | total 0 · blankLinesIgnored 3 |  |
| I10 | 100 identifiers | 50 CINs + 50 LLPINs | total 100 · valid 100 · cins 50 · llpins 50 |  |
| I11 | 1,000 identifiers | 500 CINs + 500 LLPINs | total 1000 · cins 500 · llpins 500 · invalid 0 |  |
| I12 | Very large paste (12,000 lines) | 12,000 identifiers | total 10000 · truncated {"kept":10000,"dropped":2000} | Capped at 10,000 and the user is told how many were left out. |
| I13 | One invalid among valid | R, U, L1711OMH1973PLC019786, LLPIN | total 4 · valid 3 · invalid 1 |  |
| I14 | CRLF line endings (Windows) | R␍␊U␍␊LLPIN | total 3 · valid 3 |  |
| I15 | CR line endings (old Mac) | R␍U | total 2 · valid 2 |  |
| I16 | Mixed CRLF and LF | R␍␊U␊LLPIN␍␊ | total 3 · valid 3 · blankLinesIgnored 0 |  |
| I17 | Header row | CIN, then R and U | total 2 · valid 2 · headerSkipped true |  |
| I18 | Spreadsheet rows (name, CIN) | "Reliance Industries Ltd, R" and a tab-separated row | total 2 · valid 2 |  |
| I19 | Trailing comma from a CSV column | R, then U, — each ending in a comma | total 2 · valid 2 | Regression: both were invalid (22 characters). |
| I20 | A CIN broken across two lines | L17110MH1973 ↵ PLC019786 | total 2 · invalid 2 · valid 0 | Two lines, two results. Nothing is merged behind the user’s back. |
| I21 | Every single-line matrix case in one paste | all 185 single-line cases from A–H and J | per-line results match the single checks | Each line must produce the same result as when checked alone. One bad line affects nothing else. |

## J. Security and robustness

| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |
|---|---|---|---|---|---|---|---|
| J01 | Script tag | `<script>alert(1)</script>` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` |  |
| J02 | Image with onerror | `<img␠src=x␠onerror=alert(1)>` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` | Rendered as text by React. The page test checks no element is created. |
| J03 | HTML inside a CIN | `L17110MH<b>1973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` `ILLEGAL_CHARACTER` |  |
| J04 | Spreadsheet formula | `=HYPERLINK("http://x","CIN")` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` | CSV export prefixes such cells with ' (tested in the export tests). |
| J05 | SQL injection text | `';␠DROP␠TABLE␠companies;␠--` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` |  |
| J06 | Lone surrogate | `\u{D800}` | UNKNOWN | **invalid** | — | `NOT_AN_IDENTIFIER` |  |
| J07 | Lone surrogate inside a CIN | `L17110MH\u{D800}1973PLC019786` | CIN | **invalid** | — | `CIN_LENGTH` `ILLEGAL_CHARACTER` {"position":9} |  |
| J08 | Emoji in place of a digit | `L17110MH1973PLC01978\u{1F600}` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `ILLEGAL_CHARACTER` {"position":21} | The emoji counts as ONE character (code points, not UTF-16 units). |
| J09 | Combining accent | `L17110MH1973PLC019786\u{301}` | CIN | **invalid** | — | `CIN_LENGTH` `ILLEGAL_CHARACTER` |  |
| J10 | Null character | `L17110MH1973PLC0197\u{0}86` | CIN | **invalid** | — | `CIN_LENGTH` `ILLEGAL_CHARACTER` {"position":20} |  |
| J11 | Right-to-left override (Trojan Source) | `L17110MH1973PLC\u{202E}019786` | CIN | valid | L · MH Maharashtra · 1973 · PLC | — | Removed and reported, so the displayed order can’t be faked. |
| J12 | Devanagari digits | `L\u{967}\u{96D}\u{967}\u{967}\u{966}MH1973PLC019786` | CIN | **invalid** | L · MH Maharashtra · 1973 · PLC | `ILLEGAL_CHARACTER` {"position":2,"suggestion":"1","script":"Devanagari"} | Regression: was “not an identifier”. Suggests the ASCII digit; never converts silently. |
| J13 | GSTIN pasted by mistake | `27AAACR5055K1Z7` | GSTIN | **invalid** | — | `OTHER_IDENTIFIER` |  |
| J14 | PAN pasted by mistake | `AAACR5055K` | PAN | **invalid** | — | `OTHER_IDENTIFIER` |  |

## J. Timed robustness (denial-of-service checks)

Each input is run through the whole batch pipeline. The test fails if it throws or takes longer than the budget.
Budgets are deliberately loose so the tests are stable on slow CI machines. They catch catastrophic slow-downs, not small regressions.

| ID | Case | Size | Budget |
|---|---|---|---|
| J20 | One 2 MB line | 2,000,000 chars | < 1,000 ms |
| J21 | 999 hyphens (just under the raw cap) | 999 chars | < 200 ms |
| J22 | Separators then a letter (backtracking bait) | 10,000 lines × 999 chars | < 4,000 ms |
| J23 | Thousands of commas in a row | 10,000 lines × 999 chars | < 4,000 ms |
| J28 | Alternating letter and hyphen | 10,000 lines × 999 chars | < 4,000 ms |
| J24 | Near-CIN rhythm repeated | 10,000 lines | < 3,000 ms |
| J25 | Zero-width characters everywhere | 10,000 lines | < 3,000 ms |
| J26 | 100,000 blank lines | 100,000 lines | < 2,000 ms |
| J27 | Random Unicode soup | 10,000 lines × 30 code points | < 3,000 ms |
