/**
 * Builds the bundled odds model from Open Repair Data.
 *
 *  1. Stream both CSVs (~620k repair attempts) and keep only what the model needs. Free-text notes
 *     are used to detect symptoms and never leave this script.
 *  2. Choose the smoothing strength `m` on a validation year (train < 2024, validate on 2024).
 *  3. Test honestly: train on repairs before 2025, score predictions for every repair from
 *     2025-01-01 onwards, compared with simpler baselines.
 *  4. Train on everything and write src/data/model.json, src/data/evaluation.json, docs/EVAL.md.
 *
 * Usage: npm run data:build   (run `npm run data:fetch` first)
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'csv-parse';
import { AGE_BUCKETS, ageBucket, parseAge, type AgeBucket } from '../src/lib/age.ts';
import { CATEGORIES } from '../src/lib/categories.ts';
import {
  EVAL_VARIANTS,
  EVAL_VARIANT_LABELS,
  type CategoryCheck,
  type EvalVariant,
  type EvaluationSummary,
  type Scores,
} from '../src/lib/evaluation.ts';
import {
  predict,
  type AgeCounts,
  type CategoryStats,
  type CountsModel,
  type RepairModel,
  type SymptomCell,
} from '../src/lib/model.ts';
import { BARRIER_IDS, barrierId, normalize, outcomeIndex, total, type BarrierId, type Triple } from '../src/lib/outcomes.ts';
import { SYMPTOM_IDS, SYMPTOMS, detectSymptoms, symptomApplies, type SymptomId } from '../src/lib/symptoms.ts';
import { ScoreAccumulator } from './metrics.ts';
import { extractTerms } from './terms.ts';
import {
  DATA_COMMIT,
  DATASET_LICENSE,
  DATASET_NAME,
  DATASET_URL,
  PROJECT_ROOT,
  RAW_DIR,
  SOURCE_FILES,
} from './source.ts';

const VALIDATION_START = 2024_01_01;
const TEST_START = 2025_01_01;
const SMOOTHING_GRID = [2, 5, 10, 20, 50, 100, 200, 500] as const;
const MAX_TERMS_PER_CATEGORY = 40;
const MIN_TERM_COUNT = 8;

const CATEGORY_INDEX = new Map(CATEGORIES.map((c, i) => [c.ords, i] as const));
const SYMPTOM_BIT = new Map(SYMPTOM_IDS.map((id, i) => [id, 1 << i] as const));

// ---------------------------------------------------------------------------------------------
// Ingestion
// ---------------------------------------------------------------------------------------------

/** Column-oriented storage for every repair attempt with a known outcome. */
interface Rows {
  category: number[];
  outcome: Array<0 | 1 | 2>;
  /** Index into AGE_BUCKETS, or -1 when unknown. */
  age: number[];
  /** Bitmask over SYMPTOM_IDS. */
  symptoms: number[];
  /** Event date as yyyymmdd, or 0 when missing. */
  day: number[];
}

interface Extras {
  unknown: number[];
  barriers: Array<Record<BarrierId, number>>;
  terms: Array<Map<string, number>>;
  byYear: Map<string, Triple>;
  countries: Set<string>;
  providers: Set<string>;
  firstDay: number;
  lastDay: number;
  unmappedCategories: Map<string, number>;
  fileRows: Map<string, number>;
}

function parseDay(raw: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (!match) return 0;
  return Number(match[1]) * 10_000 + Number(match[2]) * 100 + Number(match[3]);
}

function dayToIso(day: number): string {
  const s = String(day);
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

async function ingest(fileName: string, rows: Rows, extras: Extras): Promise<void> {
  const parser = createReadStream(join(RAW_DIR, fileName)).pipe(
    parse({ columns: true, bom: true, relax_column_count: true, skip_empty_lines: true }),
  );
  let count = 0;
  for await (const record of parser as AsyncIterable<Record<string, string | undefined>>) {
    count++;
    const ords = (record.product_category ?? '').trim();
    const categoryIndex = CATEGORY_INDEX.get(ords);
    if (categoryIndex === undefined) {
      extras.unmappedCategories.set(ords, (extras.unmappedCategories.get(ords) ?? 0) + 1);
      continue;
    }
    const meta = CATEGORIES[categoryIndex];
    if (!meta) continue;

    const terms = extras.terms[categoryIndex];
    if (terms) {
      for (const term of extractTerms(record.partner_product_category ?? '', ords)) {
        terms.set(term, (terms.get(term) ?? 0) + 1);
      }
    }

    const outcome = outcomeIndex(record.repair_status ?? '');
    if (outcome === null) {
      extras.unknown[categoryIndex] = (extras.unknown[categoryIndex] ?? 0) + 1;
      continue;
    }

    const day = parseDay(record.event_date ?? '');
    const bucket = ageBucket(parseAge(record.product_age));
    let mask = 0;
    if (meta.kind === 'eee') {
      for (const symptom of detectSymptoms(record.problem, ords)) {
        if (symptomApplies(symptom, ords)) mask |= SYMPTOM_BIT.get(symptom) ?? 0;
      }
    }

    rows.category.push(categoryIndex);
    rows.outcome.push(outcome);
    rows.age.push(bucket ? AGE_BUCKETS.indexOf(bucket) : -1);
    rows.symptoms.push(mask);
    rows.day.push(day);

    if (outcome === 2) {
      const barrier = barrierId(record.repair_barrier_if_end_of_life ?? '');
      const barriers = extras.barriers[categoryIndex];
      if (barrier && barriers) barriers[barrier]++;
    }
    if (day) {
      const year = String(Math.floor(day / 10_000));
      const tally = extras.byYear.get(year) ?? [0, 0, 0];
      tally[outcome]++;
      extras.byYear.set(year, tally);
      extras.firstDay = Math.min(extras.firstDay, day);
      extras.lastDay = Math.max(extras.lastDay, day);
    }
    if (record.country?.trim()) extras.countries.add(record.country.trim());
    if (record.data_provider?.trim()) extras.providers.add(record.data_provider.trim());
  }
  extras.fileRows.set(fileName, count);
}

// ---------------------------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------------------------

interface CellAggregate {
  counts: Triple;
  age: Triple[];
}

interface CategoryAggregate extends CellAggregate {
  symptoms: Map<number, CellAggregate>;
}

const emptyCell = (): CellAggregate => ({ counts: [0, 0, 0], age: AGE_BUCKETS.map((): Triple => [0, 0, 0]) });

function aggregate(rows: Rows, include: (i: number) => boolean): { global: Triple; categories: CategoryAggregate[] } {
  const categories: CategoryAggregate[] = CATEGORIES.map(() => ({ ...emptyCell(), symptoms: new Map() }));
  const global: Triple = [0, 0, 0];
  for (let i = 0; i < rows.outcome.length; i++) {
    if (!include(i)) continue;
    const category = categories[rows.category[i] ?? -1];
    const outcome = rows.outcome[i];
    if (!category || outcome === undefined) continue;
    const ageIndex = rows.age[i] ?? -1;
    const mask = rows.symptoms[i] ?? 0;

    global[outcome]++;
    category.counts[outcome]++;
    const ageTally = category.age[ageIndex];
    if (ageTally) ageTally[outcome]++;

    for (let s = 0; mask && s < SYMPTOM_IDS.length; s++) {
      if (!(mask & (1 << s))) continue;
      let cell = category.symptoms.get(s);
      if (!cell) {
        cell = emptyCell();
        category.symptoms.set(s, cell);
      }
      cell.counts[outcome]++;
      const cellAge = cell.age[ageIndex];
      if (cellAge) cellAge[outcome]++;
    }
  }
  return { global, categories };
}

function ageRecord(tallies: readonly Triple[]): AgeCounts {
  const record: AgeCounts = {};
  tallies.forEach((tally, i) => {
    const bucket = AGE_BUCKETS[i];
    if (bucket && total(tally) > 0) record[bucket] = tally;
  });
  return record;
}

function toCategoryStats(aggregateForCategory: CategoryAggregate, index: number): CategoryStats {
  const meta = CATEGORIES[index];
  const symptoms: Partial<Record<SymptomId, SymptomCell>> = {};
  for (const [bit, cell] of [...aggregateForCategory.symptoms.entries()].sort((a, b) => a[0] - b[0])) {
    const id = SYMPTOM_IDS[bit];
    if (id) symptoms[id] = { counts: cell.counts, age: ageRecord(cell.age) };
  }
  return {
    ords: meta?.ords ?? '',
    counts: aggregateForCategory.counts,
    unknown: 0,
    age: ageRecord(aggregateForCategory.age),
    symptoms,
    barriers: {},
    terms: [],
  };
}

// ---------------------------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------------------------

const VARIANTS = EVAL_VARIANTS;
type Variant = EvalVariant;
const VARIANT_LABELS = EVAL_VARIANT_LABELS;

function symptomsOf(mask: number): SymptomId[] {
  const list: SymptomId[] = [];
  for (let s = 0; mask && s < SYMPTOM_IDS.length; s++) {
    const id = SYMPTOM_IDS[s];
    if (id && mask & (1 << s)) list.push(id);
  }
  return list;
}

/** Predicts one repair; a note mentioning several symptoms gets the average of their estimates. */
function predictRow(model: CountsModel, category: CategoryStats, symptoms: SymptomId[], age: AgeBucket | null): Triple {
  if (symptoms.length === 0) return predict(model, category, { age }).probs;
  const sum: Triple = [0, 0, 0];
  for (const symptom of symptoms) {
    const p = predict(model, category, { symptom, age }).probs;
    sum[0] += p[0];
    sum[1] += p[1];
    sum[2] += p[2];
  }
  return [sum[0] / symptoms.length, sum[1] / symptoms.length, sum[2] / symptoms.length];
}

interface EvaluationRun {
  scores: Record<Variant, Scores>;
  /** The same scores restricted to electrical (powered) items, where symptoms apply. */
  electrical: Record<Variant, Scores>;
  categoryChecks: CategoryCheck[];
  trainRows: number;
}

function evaluate(
  rows: Rows,
  isTrain: (i: number) => boolean,
  isTest: (i: number) => boolean,
  smoothing: number,
  variants: readonly Variant[],
): EvaluationRun {
  const trained = aggregate(rows, isTrain);
  const model: CountsModel = { smoothing, global: { counts: trained.global } };
  const stats = trained.categories.map(toCategoryStats);
  const pGlobal = normalize(trained.global);
  const accumulators = new Map(variants.map((v) => [v, new ScoreAccumulator()] as const));
  const electricalAccumulators = new Map(variants.map((v) => [v, new ScoreAccumulator()] as const));
  const checks = CATEGORIES.map((c) => ({ ords: c.ords, n: 0, pf: 0, of: 0, px: 0, ox: 0 }));

  for (let i = 0; i < rows.outcome.length; i++) {
    if (!isTest(i)) continue;
    const categoryIndex = rows.category[i] ?? -1;
    const category = stats[categoryIndex];
    const outcome = rows.outcome[i];
    if (!category || outcome === undefined) continue;
    const age = AGE_BUCKETS[rows.age[i] ?? -1] ?? null;
    const symptoms = symptomsOf(rows.symptoms[i] ?? 0);
    const isElectrical = CATEGORIES[categoryIndex]?.kind === 'eee';

    for (const variant of variants) {
      let p: Triple;
      switch (variant) {
        case 'global':
          p = pGlobal;
          break;
        case 'category':
          p = predictRow(model, category, [], null);
          break;
        case 'category+age':
          p = predictRow(model, category, [], age);
          break;
        case 'category+symptom':
          p = predictRow(model, category, symptoms, null);
          break;
        case 'full':
          p = predictRow(model, category, symptoms, age);
          {
            const check = checks[categoryIndex];
            if (check) {
              check.n++;
              check.pf += p[0];
              check.of += outcome === 0 ? 1 : 0;
              check.px += p[0] + p[1];
              check.ox += outcome === 2 ? 0 : 1;
            }
          }
          break;
      }
      accumulators.get(variant)?.add(p, outcome);
      if (isElectrical) electricalAccumulators.get(variant)?.add(p, outcome);
    }
  }

  const scores = {} as Record<Variant, Scores>;
  for (const [variant, accumulator] of accumulators) scores[variant] = accumulator.result();
  const electrical = {} as Record<Variant, Scores>;
  for (const [variant, accumulator] of electricalAccumulators) electrical[variant] = accumulator.result();
  return {
    scores,
    electrical,
    categoryChecks: checks
      .filter((c) => c.n > 0)
      .map((c) => ({
        ords: c.ords,
        n: c.n,
        predictedFixed: c.pf / c.n,
        observedFixed: c.of / c.n,
        predictedFixable: c.px / c.n,
        observedFixable: c.ox / c.n,
      })),
    trainRows: trained.global.reduce((a, b) => a + b, 0),
  };
}

// ---------------------------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------------------------

const pct = (x: number, digits = 1): string => (Number.isFinite(x) ? `${(x * 100).toFixed(digits)}%` : '–');
const num = (x: number, digits = 4): string => (Number.isFinite(x) ? x.toFixed(digits) : '–');
const int = (x: number): string => x.toLocaleString('en-US');

function withoutCalibration(scores: Scores): Omit<Scores, 'calibration'> {
  const { calibration: _ignored, ...rest } = scores;
  return rest;
}

function renderEvalMarkdown(summary: EvaluationSummary, model: RepairModel): string {
  const t = summary.test;
  const base = t.variants.find((v) => v.id === 'global');
  const cat = t.variants.find((v) => v.id === 'category');
  const full = t.variants.find((v) => v.id === 'full');
  const improvement = (a?: { logLoss: number }, b?: { logLoss: number }): string =>
    a && b ? pct((a.logLoss - b.logLoss) / a.logLoss) : '–';

  const lines: string[] = [];
  lines.push('# Model evaluation', '');
  lines.push(
    `_Generated by \`npm run data:build\` on ${summary.generatedAt.slice(0, 10)} from ${DATASET_NAME} ` +
      `([openrepair/data@${DATA_COMMIT.slice(0, 7)}](${DATASET_URL}/tree/${DATA_COMMIT}), ${DATASET_LICENSE})._`,
    '',
  );
  lines.push('## What is being predicted', '');
  lines.push(
    'For a broken item, Worth Fixing? estimates the chance that a community repair event would **fix it on the spot**, ' +
      'find it **fixable with a part or more time**, or declare it **beyond repair** — using the product category, ' +
      'the symptom and the item\'s age. Repairs with an "Unknown" outcome are excluded.',
    '',
  );
  lines.push('## How it was tested', '');
  lines.push(
    `- **Validation:** trained on repairs before ${summary.validation.validateFrom}; the smoothing strength \`m\` was chosen by multi-class log loss on repairs from ${summary.validation.validateFrom} to ${summary.validation.validateTo}.`,
    `- **Test:** trained only on repairs before ${t.testFrom} (${int(t.trainRows)} repairs), then scored on all **${int(t.testRows)} repairs from ${t.testFrom} to ${t.testTo}** — events the model never saw.`,
    '- **Baselines:** the overall repair rate, and the product-category rate alone.',
    '',
  );
  const table = (variants: EvaluationSummary['test']['variants']): void => {
    lines.push('| Model | Log loss ↓ | Brier ↓ | AUC "fixed" ↑ | AUC "fixable" ↑ | Calibration error ↓ |');
    lines.push('|---|---:|---:|---:|---:|---:|');
    for (const v of variants) {
      lines.push(
        `| ${v.id === 'full' ? `**${v.label}**` : v.label} | ${num(v.logLoss)} | ${num(v.brier)} | ${num(v.fixed.auc, 3)} | ${num(v.fixable.auc, 3)} | ${pct(v.ece)} |`,
      );
    }
    lines.push('');
  };
  const eBase = t.electricalVariants.find((v) => v.id === 'category');
  const eFull = t.electricalVariants.find((v) => v.id === 'full');

  lines.push('## Results on the held-out test set', '');
  lines.push(`### All items (${int(t.testRows)} test repairs)`, '');
  table(t.variants);
  lines.push(
    `The full model cuts log loss by **${improvement(base, full)}** versus the overall repair rate and by **${improvement(cat, full)}** versus using the product category alone.`,
    '',
  );
  lines.push(`### Electrical items only (${int(eFull?.n ?? 0)} test repairs)`, '');
  lines.push('Symptoms only apply to powered items, so this is where the symptom model has to earn its keep:', '');
  table(t.electricalVariants);
  lines.push(
    `Adding symptoms and age lifts AUC for "fixed" from ${num(eBase?.fixed.auc ?? Number.NaN, 3)} (category only) to ` +
      `**${num(eFull?.fixed.auc ?? Number.NaN, 3)}** and cuts log loss by **${improvement(eBase, eFull)}**. ` +
      'Repair outcomes are genuinely uncertain — the same fault can be a 5-minute fix or a missing part — so the goal is honest, well-calibrated odds rather than a yes/no oracle.',
    '',
  );
  lines.push('### Calibration of "fixed on the spot" (test set)', '');
  lines.push('When the model says X%, how often was the item actually fixed?', '');
  lines.push('| Predicted range | Mean predicted | Actually fixed | Repairs |');
  lines.push('|---|---:|---:|---:|');
  for (const b of t.calibration) {
    if (!b.n) continue;
    lines.push(`| ${pct(b.from, 0)}–${pct(b.to, 0)} | ${pct(b.meanPredicted)} | ${pct(b.observed)} | ${int(b.n)} |`);
  }
  lines.push('');
  lines.push('### Per-category check (test set, largest categories)', '');
  lines.push('| Category | Test repairs | Predicted fixed | Actually fixed | Predicted fixable | Actually fixable |');
  lines.push('|---|---:|---:|---:|---:|---:|');
  for (const c of [...t.categoryChecks].sort((a, b) => b.n - a.n).slice(0, 20)) {
    lines.push(
      `| ${c.ords} | ${int(c.n)} | ${pct(c.predictedFixed)} | ${pct(c.observedFixed)} | ${pct(c.predictedFixable)} | ${pct(c.observedFixable)} |`,
    );
  }
  lines.push('');
  lines.push('### Choosing the smoothing strength', '');
  lines.push('| m | Validation log loss |', '|---:|---:|');
  for (const g of summary.validation.grid) {
    lines.push(`| ${g.m === summary.smoothing ? `**${g.m}**` : g.m} | ${num(g.logLoss, 5)} |`);
  }
  lines.push('');
  lines.push('## Coverage', '');
  lines.push(
    `- A symptom was detected in the volunteer's notes for ${pct(t.coverage.withSymptom / Math.max(1, t.coverage.electricalRows))} of electrical test repairs.`,
    `- Product age was recorded for ${pct(t.coverage.withAge / Math.max(1, t.testRows))} of test repairs.`,
    `- The shipped model is trained on all ${int(total(model.global.counts))} repairs with a known outcome (${int(model.global.unknown)} "Unknown" rows excluded).`,
    '',
  );
  lines.push('## Symptom frequencies (all electrical repairs)', '');
  lines.push('| Symptom | Repairs mentioning it | Fixed | Fixable | Beyond repair |', '|---|---:|---:|---:|---:|');
  const symptomTotals = new Map<SymptomId, Triple>();
  for (const category of model.categories) {
    for (const [id, cell] of Object.entries(category.symptoms) as Array<[SymptomId, SymptomCell]>) {
      const acc = symptomTotals.get(id) ?? [0, 0, 0];
      acc[0] += cell.counts[0];
      acc[1] += cell.counts[1];
      acc[2] += cell.counts[2];
      symptomTotals.set(id, acc);
    }
  }
  for (const [id, counts] of [...symptomTotals.entries()].sort((a, b) => total(b[1]) - total(a[1]))) {
    const p = normalize(counts);
    lines.push(`| ${SYMPTOMS[id].label} | ${int(total(counts))} | ${pct(p[0])} | ${pct(p[0] + p[1])} | ${pct(p[2])} |`);
  }
  lines.push('');
  lines.push('## Limitations', '');
  lines.push(
    '- **Selection bias.** These are items people chose to bring to free community repair events, fixed by volunteers. The odds describe that setting — not a professional workshop or a solo DIY attempt.',
    '- **Notes vs. symptoms.** Symptoms are detected with multilingual keyword rules from volunteers\' notes, which sometimes describe the diagnosis or fix as well as the symptom. In the app, people pick the symptom themselves.',
    '- **Recording differences.** Data providers record outcomes differently (for example, Repair Café Denmark does not use "Repairable"), and outcomes drift over time; the held-out test measures how well the model copes with that drift.',
    '- **Impact figures** (kg kept out of the bin, CO2e avoided) are category averages from The Restart Project\'s 2021 LCA reference data and its 50% displacement assumption — estimates, not measurements.',
    '',
  );
  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------------------------

async function main(): Promise<void> {
  for (const spec of SOURCE_FILES) {
    if (!existsSync(join(RAW_DIR, spec.name))) {
      throw new Error(`Missing ${spec.name}. Run \`npm run data:fetch\` first.`);
    }
  }

  const started = Date.now();
  const rows: Rows = { category: [], outcome: [], age: [], symptoms: [], day: [] };
  const extras: Extras = {
    unknown: CATEGORIES.map(() => 0),
    barriers: CATEGORIES.map(() => Object.fromEntries(BARRIER_IDS.map((b) => [b, 0])) as Record<BarrierId, number>),
    terms: CATEGORIES.map(() => new Map()),
    byYear: new Map(),
    countries: new Set(),
    providers: new Set(),
    firstDay: Number.POSITIVE_INFINITY,
    lastDay: 0,
    unmappedCategories: new Map(),
    fileRows: new Map(),
  };
  for (const spec of SOURCE_FILES) {
    console.log(`Reading ${spec.name}…`);
    await ingest(spec.name, rows, extras);
  }
  if (extras.unmappedCategories.size > 0) {
    console.warn('Unmapped product categories (skipped):', Object.fromEntries(extras.unmappedCategories));
  }
  console.log(`Parsed ${int(rows.outcome.length)} repairs with a known outcome in ${((Date.now() - started) / 1000).toFixed(1)}s`);

  const dated = (i: number): boolean => (rows.day[i] ?? 0) > 0;
  const day = (i: number): number => rows.day[i] ?? 0;

  // 1) Choose m on the validation year.
  const grid: Array<{ m: number; logLoss: number }> = [];
  for (const m of SMOOTHING_GRID) {
    const run = evaluate(
      rows,
      (i) => dated(i) && day(i) < VALIDATION_START,
      (i) => day(i) >= VALIDATION_START && day(i) < TEST_START,
      m,
      ['full'],
    );
    grid.push({ m, logLoss: run.scores.full.logLoss });
    console.log(`  m=${m}: validation log loss ${run.scores.full.logLoss.toFixed(5)}`);
  }
  const best = grid.reduce((a, b) => (b.logLoss < a.logLoss ? b : a));
  const smoothing = best.m;
  console.log(`Chosen smoothing m=${smoothing}`);

  // 2) Held-out test on 2025+ repairs, trained only on earlier ones.
  const testRun = evaluate(rows, (i) => dated(i) && day(i) < TEST_START, (i) => day(i) >= TEST_START, smoothing, VARIANTS);
  let testRows = 0;
  let electricalRows = 0;
  let withSymptom = 0;
  let withAge = 0;
  let testLast = 0;
  for (let i = 0; i < rows.outcome.length; i++) {
    if (day(i) < TEST_START) continue;
    testRows++;
    testLast = Math.max(testLast, day(i));
    if ((rows.age[i] ?? -1) >= 0) withAge++;
    if (CATEGORIES[rows.category[i] ?? -1]?.kind === 'eee') {
      electricalRows++;
      if ((rows.symptoms[i] ?? 0) !== 0) withSymptom++;
    }
  }
  for (const variant of VARIANTS) {
    const s = testRun.scores[variant];
    console.log(
      `  ${variant.padEnd(17)} logloss ${s.logLoss.toFixed(4)}  brier ${s.brier.toFixed(4)}  aucFixed ${s.fixed.auc.toFixed(3)}  aucFixable ${s.fixable.auc.toFixed(3)}  ece ${(s.ece * 100).toFixed(2)}%`,
    );
  }

  // 3) Final model on all data.
  const all = aggregate(rows, () => true);
  const categories: CategoryStats[] = all.categories.map((agg, index) => {
    const stats = toCategoryStats(agg, index);
    stats.unknown = extras.unknown[index] ?? 0;
    const barriers = extras.barriers[index];
    if (barriers) {
      for (const id of BARRIER_IDS) if (barriers[id] > 0) stats.barriers[id] = barriers[id];
    }
    stats.terms = [...(extras.terms[index] ?? new Map<string, number>()).entries()]
      .filter(([, count]) => count >= MIN_TERM_COUNT)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, MAX_TERMS_PER_CATEGORY);
    return stats;
  });

  const globalAge = AGE_BUCKETS.map((): Triple => [0, 0, 0]);
  const globalBarriers: Partial<Record<BarrierId, number>> = {};
  let symptomRows = 0;
  let ageRows = 0;
  for (let i = 0; i < rows.outcome.length; i++) {
    const outcome = rows.outcome[i];
    const ageIndex = rows.age[i] ?? -1;
    if (outcome === undefined) continue;
    if (ageIndex >= 0) {
      ageRows++;
      const tally = globalAge[ageIndex];
      if (tally) tally[outcome]++;
    }
    if ((rows.symptoms[i] ?? 0) !== 0) symptomRows++;
  }
  for (const category of categories) {
    for (const [id, n] of Object.entries(category.barriers) as Array<[BarrierId, number]>) {
      globalBarriers[id] = (globalBarriers[id] ?? 0) + n;
    }
  }

  const generatedAt = new Date().toISOString();
  const model: RepairModel = {
    schema: 1,
    generatedAt,
    source: {
      dataset: DATASET_NAME,
      url: DATASET_URL,
      commit: DATA_COMMIT,
      license: DATASET_LICENSE,
      files: SOURCE_FILES.map((f) => ({ name: f.name, sha256: f.sha256, rows: extras.fileRows.get(f.name) ?? 0 })),
    },
    smoothing,
    global: {
      counts: all.global,
      unknown: extras.unknown.reduce((a, b) => a + b, 0),
      age: ageRecord(globalAge),
      barriers: globalBarriers,
      byYear: Object.fromEntries([...extras.byYear.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
      countries: extras.countries.size,
      providers: extras.providers.size,
      firstEvent: dayToIso(extras.firstDay),
      lastEvent: dayToIso(extras.lastDay),
      symptomRows,
      ageRows,
    },
    categories,
  };

  const summary: EvaluationSummary = {
    generatedAt,
    smoothing,
    validation: { trainBefore: '2024-01-01', validateFrom: '2024-01-01', validateTo: '2024-12-31', grid },
    test: {
      trainBefore: '2025-01-01',
      testFrom: '2025-01-01',
      testTo: dayToIso(testLast),
      trainRows: testRun.trainRows,
      testRows,
      variants: VARIANTS.map((id) => ({ id, label: VARIANT_LABELS[id], ...withoutCalibration(testRun.scores[id]) })),
      calibration: testRun.scores.full.calibration,
      electricalVariants: VARIANTS.map((id) => ({ id, label: VARIANT_LABELS[id], ...withoutCalibration(testRun.electrical[id]) })),
      coverage: { electricalRows, withSymptom, withAge },
      categoryChecks: testRun.categoryChecks,
    },
  };

  const dataDir = join(PROJECT_ROOT, 'src', 'data');
  const docsDir = join(PROJECT_ROOT, 'docs');
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(docsDir, { recursive: true });
  writeFileSync(join(dataDir, 'model.json'), `${JSON.stringify(model)}\n`);
  writeFileSync(join(dataDir, 'evaluation.json'), `${JSON.stringify(summary, null, 2)}\n`);
  writeFileSync(join(docsDir, 'EVAL.md'), renderEvalMarkdown(summary, model));

  const knownTotal = total(all.global);
  console.log(
    `Wrote src/data/model.json (${int(knownTotal)} repairs, m=${smoothing}), src/data/evaluation.json and docs/EVAL.md ` +
      `in ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );
}

await main();
