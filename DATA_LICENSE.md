# Data licence and attribution

The source code in this repository is MIT-licensed (see `LICENSE`). The data files listed below are
**derived from openly licensed datasets and are shared under the same licence,
[Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).**

| File | What it contains |
|---|---|
| `src/data/model.json` | Aggregated outcome counts by product category, symptom and age; end-of-life barrier counts; frequent item names |
| `src/data/evaluation.json` | Held-out evaluation results of the model |
| `docs/EVAL.md` | Human-readable evaluation report |
| Impact figures in `src/lib/categories.ts` | Average product weights and pre-use CO2e per category |

No free-text repair notes, the `brand` column, dates of individual repairs or other row-level records are
redistributed. The data files contain only aggregate counts plus frequent item names from
`partner_product_category`, some of which are product names such as “MacBook”, “iPod” or “PlayStation”.

## Sources

1. **Open Repair Data** — Open Repair Alliance, *Open Repair Data v0.3, aggregate to end of July 2026*
   (`OpenRepairData_v0.3_aggregate_202607_eee.csv` and `OpenRepairData_v0.3_aggregate_202607_non-eee.csv`),
   [github.com/openrepair/data](https://github.com/openrepair/data) at commit `d1b2ab5a7b05c96645f5d4afec7951fc912639e1`.
   Licensed CC BY-SA 4.0. Data contributed by The Restart Project, Repair Café International, anstiftung,
   Repair Café Denmark, Repair Cafe Wales, Repair Café Toronto, Repair Connects, Fixit Clinic and iFixit.
2. **Environmental impact data** — The Restart Project, *Fixometer LCA data (2021)*,
   [github.com/TheRestartProject/environmental-impact-data](https://github.com/TheRestartProject/environmental-impact-data).
   Licensed CC BY-SA 4.0.

## Changes made

The raw repair records were filtered (rows with an "Unknown" outcome excluded), mapped to symptoms using
keyword rules over the `problem` text, bucketed by product age, and aggregated into counts. Item names
were mined from `partner_product_category`. Weight and CO2e averages were mapped to product categories as
documented in `src/lib/categories.ts`. All processing is reproducible with `npm run data`.

Worth Fixing? is an independent project and is not affiliated with or endorsed by the Open Repair Alliance,
The Restart Project or any data contributor.
