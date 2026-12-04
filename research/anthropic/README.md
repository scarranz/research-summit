# Anthropic — the numbers (sidebar ▸ Anthropic)

A standalone dashboard of Anthropic's reported numbers (income statement, balance sheet, cash flow, commitments, dilution),
embedded full width in a same-origin iframe, the same way as the SpaceX deep dive. Owner: Dani (DOAA351). Not a company
profile: the product and the players are known; this reads the numbers only. All UI in English.

## Where things are

| Path | What it is |
|---|---|
| `anthropic-numbers/index.html` | The page the iframe loads. Script order: Chart.js → `js/core.js` → `js/data.js` → `js/helpers.js` → `js/views/*.js` → `js/app.js`. |
| `anthropic-numbers/js/core.js` | Copy of `spacex-deep-dive/js/core.js` (chart block, legend, table, `sec`, `tile`, `seg`) plus per-series `axis` and `fmt`. |
| `anthropic-numbers/js/helpers.js` | Period sets, `tip()` hover definitions, formatters, `src()` source line. |
| `anthropic-numbers/js/data.js` | **Generated — do not edit by hand.** |
| `anthropic-numbers/js/views/<id>.js` | One file per page (ov, rev, cost, pl, bs, cash, com, who, dil, val, src). Menu order: `NAV` in `js/app.js`. |
| `research/anthropic/build_dataset.py` | Every reported number, with its line in the prospectus, and 100 tie-out checks (quarters sum to 9M and FY, statements foot, functional = natural opex, Jun→Sep notes move = Q3 revaluation). |
| `research/anthropic/gen_data.py` | Writes `data.js` from the dataset. |
| `research/anthropic/sources/` | `ANTHROPIC_424B4_Prospectus.md` (final prospectus, Dec 2026) and two pages of the earlier prospectus (six months to Jun 30 2026): balance sheet and opex by function. |

## Periods

Annual = FY23 · FY24 · FY25 · LTM Sep-26 (4Q25 + 9M26). 9M = 9M25 · 9M26. Quarterly = 1Q25–3Q26 (the 424B4 gives quarterly
P&L). Cost by function and the balance sheet exist only for H1 + Q3 (the earlier prospectus gives six months to Jun 30, so Q1
and Q2 cannot be separated; Q3 = 9M − 6M).

## Rules the content follows

- **Reported numbers only, GAAP.** Nothing is adjusted away (stock comp and donations stay in). No forecasts: the company gives no guidance.
- **Every section ends with its source** (424B4 PDF page). Our arithmetic is labelled; our inferences are labelled "Our read".
- **Minimal text.** Tiles, one chart per section, terms explained on hover (`tip()`), tables inside the chart dropdown.

## Changing it

1. Numbers: edit `build_dataset.py`, run `python research/anthropic/build_dataset.py` (all checks must pass), then `python research/anthropic/gen_data.py`.
2. A page: `anthropic-numbers/js/views/<id>.js` + its `<script>` line in `index.html` + its entry in `NAV`.
3. Check locally: serve the repo (`serve.ps1`, localhost:8000) and open `/anthropic-numbers/index.html`; no console errors, no `NaN`/`undefined`.
4. Branch + PR as usual (CLAUDE.md git workflow).
