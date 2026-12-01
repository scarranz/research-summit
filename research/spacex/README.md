# SpaceX (SPCX) — research context

Since Dec 1 2026 the SpaceX deep dive lives **inside the company profile** (Companies ▸ SpaceX). The separate sidebar tab
(below Derivatives) and the `spacex-deep-dive/` folder were removed (SAB). Owner: SAB. Build log: `docs/profiles/SPCX.md`.

## Where each page went

| Dashboard page | In the profile |
|---|---|
| Overview | Overview (the profile's own, built with the playbook) |
| Financials · Cash & financing · Valuation | Deep Dive ▸ Miscellaneous ▸ Financial Model · Funding · Scenario Valuation |
| AI & compute · Starship & launch · Launch & mass to orbit · Starlink · Orbital compute · Defense · Why this operator · What can go wrong · Stated targets · Sources & open questions | Deep Dive ▸ Miscellaneous (one sub-tab each) |
| Customers | Deep Dive ▸ Top Line ▸ Customers, under the engine's section (only what the engine does not already show) |
| Segment economics | Deep Dive ▸ Bottom Line ▸ Segments, under the existing pane |
| Management & ownership | Deep Dive ▸ Management ▸ Leadership & Ownership |

## How it is built

- `js/overviews/spcx-misc.js` holds every one of those views. It is **generated** by `scripts/spcx/gen_spcx_misc.py` from the
  standalone dashboard, whose master copy is SAB's Drive folder `Summit/Docs/Extras/Team/SAB/Company Analisys/SpaceX/SpaceX Dashboard`
  (also the source of the shared investor artifact). The generator repeats the port edits and draws everything with the portal's
  components (section titles, KPI tiles, chips, chart cards, "Period detail", tables); the views' own CSS goes to `css/spcx.css`.
- To change a page: edit it in the Drive dashboard, then from the repo root run
  `py -I scripts/spcx/gen_spcx_misc.py . "<Drive>/Summit/Docs/Extras/Team/SAB/Company Analisys/SpaceX/SpaceX Dashboard"`.
  Hand edits to `spcx-misc.js` are lost on the next run.
- `js/overviews/spcx.js` mounts the views in the profile's tabs.

## Sources

`research/spacex/sources/` keeps the public sources the numbers come from: `SPCX_424B4_Prospectus.md`, `SPCX_10-Q_2Q26.md`,
`SPCX_10-Q_3Q26.md`, the Q2/Q3 2026 earnings releases, `SPCX_calls_2Q26_3Q26.txt` (call transcripts — every quote on the page
must match it word for word) and `ELON_MEDIA_GUIDE.md` (Musk interviews and stated targets).

**Not in this repo (the repo is public):** SAB's working notes (`SPCX_DeepDive.md`), the sell-side reports, the Bloomberg
consensus export and the Bloomberg SPLC. They stay in SAB's Drive folder `Summit/Docs/Extras/Team/SAB/Company Analisys/SpaceX/`.

## Rules the content follows (keep them)

- **Primary sources first** — filings, releases, call transcripts. Sell-side and press are allowed but labelled on the page
  ("Sell-side", "Press report only"); our own inferences are labelled "Our inference" / "Our read".
- **Consensus only** in the income statement, Funding and Scenario Valuation defaults (SAB, Nov 25 2026). Bloomberg fields come
  from different analyst sets, so lines don't always add up — grey "reconciling" rows show the gap instead of hiding it.
- **Frozen data.** Nothing is fetched at runtime except the share price (live from Massive in the profile).
- **Open items:** whether the 455.8M-share early lock-up release was triggered; Roelof Botha's board seat (FT report, not yet in a filing).
