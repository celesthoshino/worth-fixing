# Worth Fixing?

**Broken? Don’t bin it yet.** Worth Fixing? tells you the odds of getting a broken item fixed, learned from
**601,544 real repair attempts** logged by volunteers at Repair Cafés, Restart Parties and similar events in
34 countries.

<p align="center">
  <img src="docs/screenshots/result.png" alt="Worth Fixing? showing a 73% chance of fixing a 5–10 year old vacuum cleaner with a motor problem, based on 1,132 similar repairs" width="880">
</p>

**Live demo:** [celesthoshino.github.io/worth-fixing](https://celesthoshino.github.io/worth-fixing/) ·
**Demo video:** _add your YouTube/Vimeo link_ · Built for **Arbiter Hacks V1 — Theme Track: Rethinking Waste**

- No sign-up, no API keys, no tracking, no server: a static site with the statistics built in.
- Works on phones, in light and dark mode, and with a keyboard or screen reader.

---

## The problem

The greenest gadget is the one you already own, and the moment it breaks is when it is most likely to
become waste.

- The world generated **62 billion kg of e-waste in 2022**, and only **22.3%** was documented as properly
  collected and recycled ([Global E-waste Monitor 2024](https://unitar.org/about/news-stories/press/global-e-waste-monitor-2024-electronic-waste-rising-five-times-faster-documented-e-waste-recycling)).
- **77% of EU citizens** say they would rather repair than replace
  ([European Parliament, citing Eurobarometer](https://www.europarl.europa.eu/news/en/press-room/20201120IPR92118/)).
  But at the moment of decision nobody knows whether a repair is likely to work, so the default wins:
  bin it, buy new.
- The answer already exists. Community repair groups have published the outcomes of 600,000+ repair
  attempts as [open data](https://github.com/openrepair/data). It is just locked in 115 MB of CSV.

Worth Fixing? turns that data into a ten-second answer at the moment it matters.

## What it does

1. **Find your item.** Search understands everyday names, typos and **1,400+ real item names mined from repair
   logs in several languages** (“hoover”, “staubsauger”, “grille-pain”…). Type a sentence like
   *“my kettle won’t heat up”* and it picks up the symptom too.
2. **Say what’s wrong and how old it is.** Tap a symptom (up to 14, depending on the item) or describe it in
   your own words in English, Dutch, German, French or Danish.
3. **Get honest odds:** the chance it is fixed on the spot, fixable with a part or more time, or beyond
   repair, plus the exact number of similar repairs behind the estimate.
4. **Act on it:** why repairs of this item fail, safe first checks, where to get help (Repair Café map,
   iFixit, Restart Parties, Fixit Clinic) and what a repair saves in kg and CO₂e.
5. **Close the loop:** log your decision in **My repairs**, then report back whether it worked.

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home page: a sentence typed into the search box finds Kettle and notes the heating symptom" width="49%">
  <img src="docs/screenshots/mobile.png" alt="Mobile, dark mode: an 86% chance of fixing a laptop with a battery problem" width="24%">
</p>

The **The data** page explains every number: fix rates for all 46 item types, why repairs fail
(spare parts, missing or too expensive, explain **43%** of recorded failures), the effect of age, and
how accurate the odds are.

## How it works

```mermaid
flowchart LR
  A["Open Repair Data<br/>619,873 repair records<br/>(2 CSVs, 115 MB)"] -->|"fetch.ts: pinned commit<br/>+ SHA-256 check"| B["build.ts"]
  B -->|"symptoms from notes (5 languages)<br/>age buckets · item names"| C["Outcome counts<br/>category × symptom × age"]
  C -->|"tune on 2024,<br/>test on 2025–26"| D["docs/EVAL.md"]
  C --> E["src/data/model.json<br/>99 KB · 29 KB gzipped"]
  E --> F["React app<br/>odds computed in the browser"]
```

1. **Pinned, verified data.** `npm run data:fetch` downloads a fixed release of Open Repair Data (both the
   electrical and non-electrical files) and checks each file’s SHA-256 hash.
2. **Symptoms from volunteers’ notes.** The free-text `problem` field is written in many languages.
   `src/lib/symptoms.ts` maps it onto 14 symptoms with curated, accent-insensitive keyword rules
   (*“geht nicht an”*, *“ne chauffe plus”*, *“laadt niet op”*…). The notes never leave the build script;
   the app only ships counts.
3. **The odds model** (`src/lib/model.ts`) is a hierarchical back-off. Each estimate starts from all repairs
   and narrows: product category → category × symptom → category × symptom × age. At each step the outcome
   mix of matching repairs is blended with the step above using *m* pseudo-repairs:

   > p = (counts + m · prior) / (n + m)

   Big samples speak for themselves, and tiny ones lean on broader evidence, so three lucky repairs never
   read as 100%. *m* = 50 was chosen on a validation year. Because the model is just counts, every answer
   can say exactly how many real repairs it rests on.
4. **The same code runs everywhere.** The pipeline and the browser import the same TypeScript modules for
   symptom detection and prediction, so what was evaluated is exactly what ships.

## Does it work?

The model was trained only on repairs **before 2025** and then scored on all **241,109 repairs from
January 2025 to July 2026**: events it had never seen. Full report: [`docs/EVAL.md`](docs/EVAL.md).

| Held-out test (all items) | Log loss ↓ | AUC “fixed” ↑ | Calibration error ↓ |
|---|---:|---:|---:|
| Overall repair rate (baseline) | 0.836 | 0.500 | 4.1% |
| Product category only | 0.758 | 0.714 | 1.7% |
| **Worth Fixing?** (category + symptom + age) | **0.742** | **0.740** | 2.3% |

- **Well calibrated.** When the model says ~55%, about 58% of those items were actually fixed. Across all
  bins the average gap is 2.3 percentage points.
- **Symptoms matter.** On electrical items, symptoms lift AUC from 0.59 (category only) to 0.64.
- **Honest about uncertainty.** The same fault can be a five-minute fix or a missing part, so the goal is
  well-calibrated odds rather than a yes/no oracle.

<p align="center"><img src="docs/screenshots/data.png" alt="Calibration chart and comparison tables on the data page" width="820"></p>

## Measuring impact

The tool is built to be measured. Each check is anonymous and stays on the device unless a deployment
adds opt-in reporting.

- **Decisions:** the share of people who choose *fix it myself / repair café / repair shop* over *replace it*.
- **Outcomes:** “Did it work?” follow-ups turn decisions into items repaired, kg kept out of the waste
  stream and CO₂e avoided (using The Restart Project’s per-category averages).
- **Accuracy:** predicted odds versus reported outcomes, and a re-run of the held-out evaluation on every
  new Open Repair Data release.

A pilot with a repair café network or a council’s waste pages would A/B test showing the odds versus not
showing them, and report the change in repair attempts per 100 broken items.

## Run it locally

Requires **Node 22.22+ or 24.15+**. The data pipeline runs TypeScript directly with Node’s built-in type
stripping, and the test environment (jsdom) needs these versions.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + UI tests (Vitest)
npm run build      # type-check and build the static site into dist/
```

Rebuild the model from the raw data (optional; the generated files are committed):

```bash
npm run data       # downloads ~115 MB (pinned + checksummed), rebuilds src/data/ and docs/EVAL.md in ~10 s
```

## Deploy

The included workflow (`.github/workflows/deploy.yml`) type-checks, tests, builds and publishes to
**GitHub Pages** on every push to `main`. In the repository, open **Settings → Pages** and set
**Source** to **GitHub Actions**. The site uses relative paths and hash routing, so it also works on
Netlify, Vercel, Cloudflare Pages or any static host.

## Project structure

```
worth-fixing/
├── pipeline/             data pipeline (Node runs the TypeScript directly)
│   ├── fetch.ts          download the pinned Open Repair Data files, verify SHA-256
│   ├── build.ts          620k rows → counts, validation, held-out test, outputs
│   ├── metrics.ts        log loss, Brier score, AUC, calibration
│   ├── terms.ts          mine real item names for search
│   └── source.ts         pinned dataset version and file hashes
├── src/
│   ├── lib/              shared by the pipeline and the app
│   │   ├── symptoms.ts   multilingual symptom detection
│   │   ├── model.ts      the odds model
│   │   ├── search.ts     typo-tolerant item search
│   │   ├── categories.ts 46 item types, icons, Restart weight & CO₂e figures
│   │   └── …             tips, help links, repair log, formatting, router
│   ├── data/             generated model.json + evaluation.json (CC BY-SA 4.0)
│   ├── components/       result card, search, hand-built SVG/CSS charts
│   └── pages/            Check an item · The data · My repairs
├── tests/                Vitest unit and UI tests
└── docs/                 EVAL.md, SUBMISSION.md, DEMO-SCRIPT.md, screenshots
```

## Accessibility, privacy and safety

- Keyboard-friendly search (combobox with arrow keys), toggle chips, visible focus, skip link, screen-reader
  labels on every chart, and a **table view** for every chart on the data page.
- Chart colours were checked for colour-vision deficiency in both themes, and every value is also shown
  as text.
- No accounts, cookies, analytics or network requests. “My repairs” lives in the browser’s local storage.
- Repair tips are deliberately conservative (nothing that involves opening mains-powered appliances), with
  clear safety warnings for batteries, microwaves and capacitors.

## Limitations

- **Selection bias.** These are items people chose to bring to free repair events, fixed by volunteers.
  The odds describe that setting; a professional workshop or a confident DIYer may do better or worse.
- **Symptoms in the training data come from volunteers’ notes**, which sometimes describe the fix as well as
  the fault. In the app, people choose the symptom themselves. A symptom was detected for about half of
  electrical repairs, and age is recorded for about a third.
- **Impact figures are category averages** (Restart Project LCA data, 2021, with its 50% displacement
  assumption), not measurements of your item.

## What’s next

- **Pilot with a partner** (a repair café network or a council’s “broken electricals” page), embedding the
  checker and A/B testing its effect on repair attempts.
- **Opt-in outcome sharing**, so real-world results flow back into Open Repair Data.
- **Photo identification** of the item with a small on-device model, keeping the no-server design.
- **Repair vs. replace costs**, and more languages for symptoms and the interface.
- **Evidence for policy:** the barrier data (spare parts, missing repair information) is exactly what the
  EU’s right-to-repair rules ([Directive (EU) 2024/1799](https://circular-cities-and-regions.ec.europa.eu/support-materials/eu-regulations-legislation/directive-eu-20241799-repair-goods))
  aim to fix.

## Data, licences and credits

- Code: **MIT** ([`LICENSE`](LICENSE)).
- Repair statistics in `src/data/` and `docs/EVAL.md`: **CC BY-SA 4.0**, derived from
  [Open Repair Data](https://github.com/openrepair/data) by the Open Repair Alliance and its contributors
  (The Restart Project, Repair Café International, anstiftung, Repair Café Denmark, Repair Cafe Wales,
  Repair Café Toronto, Repair Connects, Fixit Clinic, iFixit). See [`DATA_LICENSE.md`](DATA_LICENSE.md).
- Weights and embodied carbon: The Restart Project’s
  [environmental impact data](https://github.com/TheRestartProject/environmental-impact-data), CC BY-SA 4.0.
- Icons: [Lucide](https://lucide.dev) (ISC).

Worth Fixing? is an independent project, not affiliated with or endorsed by any of these organisations.
Thank you to the thousands of volunteers who logged every repair.
