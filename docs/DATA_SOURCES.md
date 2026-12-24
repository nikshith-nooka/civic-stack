# Data sources

Registry of every source civic-stack uses or has considered, with access and reuse status. Verbatim licence quotes, URLs and dates read are in [sources.md](sources.md) (section numbers below point there); this file does not repeat them. Counts and hashes come from each file's `meta` block on `main` (82a6697) and from a `python3` count run for this audit.

---

## 1. Data files in the repo

| File | Rows | `meta.source_url` | Date | `meta.sha256` | Count checks |
|---|---|---|---|---|---|
| `data/jan-aushadhi.json` | **2,111** rows; 2,111 unique drug codes | https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/feb/doc202626781701.pdf | `fetched_on` 2026-12-23 | `f54a140d9dc82880dcbb7672c18942417e8c9fe904376c742b6319665cdf9a08` (the PDF) | `stated_rows` 2110, `checked_rows` 2111, `pages` 97, `duplicate_drug_codes` []. The PDF title says 2,110; the table has an extra out-of-order row `2111 1460 Insulin Pen 1's` (PR #27, asserted in `packages/ingest/tests/test_jan_aushadhi.py`) |
| `data/public-authorities.json` | **2,923** authorities (2,923 unique ids, 2,920 unique names, 89 ministries) | https://rtionline.gov.in/request/allpa.php?pageid=1679091c5a880faf6fb5e6087eb1b2dc | `fetched_on` 2026-12-24 | `a5e4d21be657cc799324067d9b0569824cfe09939759d0cf73c0c3e26f8d4918` (the HTML) | `stated_total` 2932, `table_rows` 3130, `parsed_total` 2923. 207 authorities appear twice on the page; 9 stated ones are not on the page (PR #37) |
| `data/rti-act.json` | **209** units (31 sections, 2 schedules; 13 units carry amendment notes) | https://rti.dopt.gov.in/Writereaddata/RTI%20Act,%202005%20(Amended)-English%20Version.PDF | `as_on` 2025-11-18 (no `fetched_on` field) | `6556ed59c159c8aa3dce769bddfe2af0b1a63f0e515c40f96ccf264337fcb009` (of `data/raw/rti-act-2005.txt`, re-checked with `shasum -a 256`) | Sections 1..31 match the arrangement; 9 reviewed extraction corrections (`rti_act_corrections.py`, PR #39). The source PDF's own SHA-256 is in sources.md §1a |
| `data/raw/rti-act-2005.txt` | Text of the Act | Same as above | Read 2026-12-24 | `6556ed59…b009` | Input to `python -m civic_ingest rti-act` |

The source PDFs/HTML are not committed; only their hashes are.

---

## 2. Source registry

"Access" = could an automated fetcher read it on 2026-12-24 (sources.md). "Reuse" summarises the terms; read the quote in sources.md before relying on it.

| Source (sources.md §) | Provides | Used by | Access | Reuse / licence terms | Attribution required | Update frequency | Known limits | Fallback in the app |
|---|---|---|---|---|---|---|---|---|
| RTI Act 2005, amended, DoPT PDF (§1a) | Act text, as on 18 Nov 2025 | RTI: `/act`, draft and appeal citations | VERIFIED | Statute text; site footer "All Rights Reserved", no reuse page | Not stated; app cites DoPT as source on Act pages | When the Act is amended; not on a schedule | PDF extraction errors corrected by hand (9); amendments after 18 Nov 2025 not tracked | None needed: bundled JSON |
| India Code (§1b) | Official consolidated Act | Not used | NOT VERIFIED (page built in the browser) | Unknown | Unknown | — | Terms unreadable | DoPT PDF used instead |
| RTI Rules 2012, CIC copy of the Gazette (§2) | Fee Rs 10 (r.3), copies Rs 2/page (r.4), BPL exemption (r.5) | RTI: fee sentences in `templates.ts` | VERIFIED | Gazette notification; CIC site needs permission (§8) for its own material | Not stated | When amended | Later amendments not checked | Rules cited as text in templates; no data file |
| rtionline.gov.in policies (§3a) | Reuse terms for the portal | — | VERIFIED | Free reuse without permission, accurately, not misleading; no framing | **Yes**: "source must be prominently acknowledged". Shown on `/about` (§4) | — | — | — |
| rtionline.gov.in public authority list (§3b) | 2,923 central public authorities + ministry | RTI `/` suggestions | VERIFIED | As §3a | **Yes** (as §3a) | Live page; changes not tracked | 9 stated authorities missing; some bodies (LIC, TRAI, ECI, RGI) not in the list (PR #37); 3 names repeat | Hand-written keyword table first; state matters get a fixed message |
| PIB annexure: 2,110 PMBJP generic medicines till 31.12.2025 (§5) | Drug code, generic name, unit size; **no prices** | MedPrice search and pages | File VERIFIED (fetched, hashed); pib.gov.in terms **NOT VERIFIED** (HTTP 403) | PIB Fact Check copy: free reuse without prior approval (not confirmed for pib.gov.in) | Not confirmed; app names the PIB list and its date in the footer | One-off annexure ("till 31.12.2025") | 53 rows don't parse into a salt with strength (PR #33); list date is fixed | Unparsed rows still findable by name |
| pmbi.co.in Product & MRP list (§6) | Prices (2,453 products per PLAN.md) | Not used | VERIFIED (terms) | Reuse only "after taking proper permission by sending a mail" | — | Unknown | Permission not yet asked | Prices not shown; medicine page says why |
| NPPA ceiling prices (§9) | Ceiling prices | Not used | NOT VERIFIED (DNS failure) | Unknown | — | — | — | Not shown |
| data.gov.in (§7) | Candidate datasets | Not used | NOT VERIFIED (HTTP 403) | GODL not confirmed | — | — | — | — |
| CIC copyright policy (§8) | Reuse terms for cic.gov.in | — | VERIFIED | Reuse after permission by mail | — | — | — | Only the Gazette rules are cited |
| sansad.in / Lok Sabha (§4) | Parliament questions | MP Tracker (paused) | VERIFIED (terms) | No reproduction without permission | Yes, if referred to | — | Needs permission | MP Tracker paused (#21) |
| TCPD-IPD / LokDhaba (§9–13) | Lok Sabha Question Hour data | MP Tracker (paused) | NOT VERIFIED (timeout / refused) | Unknown | — | — | Licence unconfirmed | Paused (#21) |
| rajyasabha.nic.in (§9–13) | Rajya Sabha data | Not used | NOT VERIFIED (timeout) | Unknown | — | — | — | — |
| Telangana SIC (§9–13) | State RTI | Not used (state RTI out of scope for v1) | NOT VERIFIED (DNS) | Unknown | — | — | — | State matters get a "file with the State PIO" message |

---

## 3. How data is refreshed

| Step | Command / file |
|---|---|
| Jan Aushadhi | `python -m civic_ingest jan-aushadhi <pdf> --url … --date … --expected 2111` (default expected 2110 fails on the current PDF) |
| Public authorities | `python -m civic_ingest.rti_authorities` over a saved copy of `allpa.php` with `--expected 2923` (default: the stated total, which fails) |
| RTI Act | `python -m civic_ingest rti-act data/raw/rti-act-2005.txt` (applies `rti_act_corrections.py`; a correction that no longer matches exactly once raises) |
| MedPrice index | `npx vitest run --root app/lib -u` in `apps/medprice` regenerates `compositions.generated.json` |

There is no scheduled refresh; PLAN.md's weekly GitHub Action does not exist. A changed source fails the row-count checks loudly rather than silently changing counts.

---

## 4. Attribution shown in the apps

| App | Where | Text source |
|---|---|---|
| RTI Saathi | `/about`, Act pages | `/about` text from `apps/rti/app/i18n/en.ts:286` ("Source: RTI Online, Department of Personnel and Training, Government of India."), matching `meta.acknowledgement` in `data/public-authorities.json`; `/act/:unit` links `act.meta.source_url` (`routes/act-unit.tsx`) |
| MedPrice | Footer on every page, medicine page | PIB list name, date and entry count, tested against `data/jan-aushadhi.json` meta in `apps/medprice/app/lib/format.test.ts` |
