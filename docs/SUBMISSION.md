# Devpost submission — Worth Fixing?

> **Before you paste:** copy each section into the matching Devpost field and replace the bracketed video
> link. If the Arbiter Hacks rules ask entrants to disclose AI tools, add them under “Built with”.
> Delete this note.

**Project name:** Worth Fixing?

**Tagline / elevator pitch (under 200 characters):**
Broken? Don’t bin it yet. See your odds of getting it fixed, learned from 601,544 real community repair
attempts, plus safe first checks and where to get help.

**Track:** Theme Track — Rethinking Waste

**Links:** Live demo: https://celesthoshino.github.io/worth-fixing/ · Code: https://github.com/celesthoshino/worth-fixing ·
Video: [YouTube/Vimeo URL]

---

## Inspiration

Most broken things don’t have to become waste. At repair cafés, volunteers fix about two thirds of what
people bring in on the spot. But at home, the moment something breaks is the moment nobody knows whether
fixing it is realistic, so the default wins: bin it, buy new. Meanwhile, repair groups have published
the outcomes of more than 600,000 repair attempts as open data. We wanted to put that evidence in
people’s hands at exactly the moment they decide.

## What it does

Worth Fixing? answers one question: **is this worth fixing?**

1. **Find your item** by typing anything: “hoover”, “staubsauger”, a typo, or a whole sentence like
   *“my kettle won’t heat up”*. Search knows 46 item types and 1,400+ real item names mined from repair logs.
2. **Say what’s wrong and how old it is.** Tap a symptom or describe it in your own words. It understands
   English, Dutch, German, French and Danish.
3. **Get honest odds:** how often items like yours were fixed on the spot, were fixable with a part or more
   time, or were beyond repair. Each estimate shows exactly how many real repairs it rests on. The same
   kettle is **83%** fixable when the cable is the problem but **31%** when it won’t heat.
4. **Act on it:** why repairs of this item usually fail, safe first checks, links to Repair Cafés, iFixit,
   Restart Parties and Fixit Clinic, and what a repair saves (for example, about 6.8 kg of waste and 18 kg
   of CO₂e for a vacuum cleaner).
5. **Close the loop:** log what you decided in “My repairs” and report back whether it worked. Your
   running total shows kilograms kept out of the bin.

A **The data** page shows fix rates for every item type and why repairs fail. Spare parts, missing or too
expensive, cause 43% of recorded failures. The page also shows how accurate the odds are. Everything
works with no account, no API key and no tracking.

## How we built it

- **Data:** Open Repair Data v0.3 from the Open Repair Alliance: 619,873 repair records from 9 organisations
  in 34 countries, 2012–2026, CC BY-SA 4.0. A fetch script pins the exact release and verifies SHA-256
  hashes, so every number is reproducible.
- **Symptoms from messy, multilingual notes:** volunteers’ free-text notes are mapped onto 14 symptoms with
  accent-insensitive keyword rules in five languages, scoped per device type (“slow” on a clock is not a
  software problem).
- **The model:** a hierarchical back-off over outcome counts. Each estimate goes from product category to
  category × symptom to category × symptom × age, blending each level with the one above using *m*
  pseudo-repairs. Small samples can’t produce overconfident odds, and every number is traceable to real
  repairs. *m* was tuned on 2024 data.
- **Honest evaluation:** trained only on repairs before 2025, then scored on all 241,109 repairs from 2025 to
  mid-2026. It cuts log loss 11% versus the overall repair rate. Calibration error is 2.3 points: when it says
  ~55%, about 58% were fixed. Adding symptoms lifts AUC on electrical items from 0.59 to 0.64.
- **Impact numbers:** The Restart Project’s per-category product weights and embodied-carbon averages.
- **App:** React 19 + TypeScript + Vite, a static site with the model bundled as 29 KB (gzipped) of counts.
  The pipeline and the browser share the same TypeScript code, so what we tested is exactly what ships.
  Charts are hand-built SVG/CSS with colour-blind-checked palettes, table views and keyboard tooltips.
- **Quality:** strict TypeScript, unit and UI tests with Vitest and Testing Library, and a GitHub Actions
  workflow that tests and deploys to GitHub Pages.

## Challenges we ran into

- **Free text in many languages.** “Gaat niet aan”, “geht nicht an” and “won’t turn on” are the same
  symptom; “switch on” is not a broken switch; “cordless” is not a cord. We iterated on the keyword rules
  with unit tests for each trap.
- **Being honest with sparse data.** A three-way breakdown by item, symptom and age often has only a
  handful of repairs. The back-off model and the “based on N repairs” line keep small samples from
  producing overconfident odds.
- **Colour that works for everyone.** Our first green/amber/red outcome palette failed a colour-vision
  deficiency check. We moved to two blues (fixable) and a red (beyond repair), validated in light and dark
  mode.

## Accomplishments that we’re proud of

- Real evidence, not guesses: every answer traces back to real repair attempts, with a held-out test on
  241,109 newer repairs.
- It is deployable today, at zero running cost: no servers, no keys and no personal data.
- The barrier data turns individual frustration into evidence for right-to-repair policy.

## What we learned

Repair is far more successful than most people assume: two thirds fixed on the spot, four in five fixed or
fixable. When a repair failed and volunteers recorded why, spare parts (missing or too expensive) were the
top reason, followed by worn-out products and missing repair information. We also learned that
a well-calibrated “maybe” is more useful than a confident wrong answer.

## What’s next for Worth Fixing?

- **Pilot** with a repair café network or a council’s “broken electricals” page, A/B testing the effect of
  showing the odds.
- **Opt-in outcome sharing**, so results flow back into Open Repair Data.
- **Photo identification** with an on-device model (still no server), repair-vs-replace cost estimates,
  and more languages.
- **Policy evidence:** publish barrier insights per product category to support right-to-repair rules such
  as the EU’s Directive 2024/1799.

## Theme Track: the waste problem and how we’d measure success

The problem we target is the disposal of **broken household items that could have been repaired**: small
electricals such as kettles, vacuums, laptops, lamps and headphones, plus clothes, bikes and furniture. They
are thrown away at the moment they break because people can’t tell whether a repair is realistic. E-waste
alone reached 62 billion kg in 2022, with only 22.3% documented as recycled (Global E-waste Monitor 2024).
Yet in 601,544 community repair attempts, 66% of items were fixed on the spot and 81% were fixed or
fixable. Repair prevents waste outright instead of processing it. Worth Fixing? intervenes at that
decision point with evidence-based odds and a route to repair.

We would measure success in a pilot with a repair café network or a council’s waste pages, A/B testing
showing the odds versus not showing them. We would track:
1. the share of users who choose a repair route over replacement;
2. the share of those repairs that succeed, from in-app “did it work?” follow-ups, converted to kg of
   waste prevented and CO₂e avoided with The Restart Project’s per-category factors;
3. prediction quality, re-running our held-out evaluation (currently 2.3 points of calibration error on
   241,109 unseen repairs) on every new Open Repair Data release.

Success means more repair attempts per 100 broken items, with odds that stay well calibrated.

## Built with

typescript · react · vite · node.js · vitest · testing-library · lucide · github-actions · github-pages ·
open-repair-data · restart-project-lca-data
