import { useMemo, useRef, useState } from 'react';
import { BarList } from '../components/charts/BarList.tsx';
import { CalibrationPlot } from '../components/charts/CalibrationPlot.tsx';
import { ChartCard, DataTable, type TableSpec } from '../components/charts/ChartCard.tsx';
import { Columns } from '../components/charts/Columns.tsx';
import { OutcomeLegend, ThinOutcomeBar } from '../components/OutcomeBar.tsx';
import { EVALUATION, ITEMS, MODEL, TOTALS, type Item } from '../data/index.ts';
import { useFocusHeading, usePageTitle } from '../hooks/usePage.ts';
import { AGE_BUCKETS, AGE_LABELS, type AgeBucket } from '../lib/age.ts';
import type { EvalVariant, VariantScores } from '../lib/evaluation.ts';
import { compact, mass, percent, roundShares, whole } from '../lib/format.ts';
import { fixableChance, fixablePercent, predict } from '../lib/model.ts';
import { BARRIERS, normalize, total, type BarrierId, type Triple } from '../lib/outcomes.ts';
import { navigate } from '../lib/router.ts';
import { SYMPTOM_IDS } from '../lib/symptoms.ts';

type Filter = 'all' | 'eee' | 'unpowered';

const FILTERS: Record<Filter, string> = { all: 'All items', eee: 'Electrical', unpowered: 'Non-electric' };

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="kpi">
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      {note && <p className="kpi-note">{note}</p>}
    </div>
  );
}

function CategoryRates() {
  const [filter, setFilter] = useState<Filter>('all');
  const rows = useMemo(
    () =>
      ITEMS.filter((i) => filter === 'all' || i.meta.kind === filter)
        .map((item) => ({ item, probs: predict(MODEL, item.stats).probs, n: total(item.stats.counts) }))
        .sort((a, b) => fixableChance(b.probs) - fixableChance(a.probs)),
    [filter],
  );
  const table: TableSpec = {
    columns: ['Item', 'Fixed', 'Fixable later', 'Beyond repair', 'Repairs'],
    numeric: [1, 2, 3, 4],
    rows: rows.map(({ item, probs, n }) => {
      const [fixed = 0, later = 0, beyond = 0] = roundShares(probs);
      return [item.meta.label, `${fixed}%`, `${later}%`, `${beyond}%`, whole(n)];
    }),
  };
  const open = (item: Item): void => navigate('check', { item: item.meta.slug });

  return (
    <ChartCard
      title="How often does each kind of item get fixed?"
      description="Sorted by the chance an item was fixed or found fixable. Tap any item to check your own."
      table={table}
    >
      <div className="filter-row" role="group" aria-label="Filter items">
        {(Object.keys(FILTERS) as Filter[]).map((key) => (
          <button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {FILTERS[key]}
          </button>
        ))}
      </div>
      <OutcomeLegend />
      <ul className="rate-list">
        {rows.map(({ item, probs, n }) => (
          <li key={item.meta.slug}>
            <button
              type="button"
              className="rate-row"
              onClick={() => open(item)}
              aria-label={`${item.meta.label}: ${fixablePercent(probs)}% fixable (${roundShares(probs)[0] ?? 0}% fixed on the spot), ${whole(n)} repairs`}
            >
              <span className="rate-name">{item.meta.label}</span>
              <ThinOutcomeBar probs={probs} />
              <span className="rate-value">{fixablePercent(probs)}%</span>
              <span className="rate-n">{compact(n)}</span>
            </button>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}

function Barriers() {
  const entries = (Object.entries(MODEL.global.barriers) as Array<[BarrierId, number]>).sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((acc, [, n]) => acc + n, 0);
  const parts = (MODEL.global.barriers.parts_unavailable ?? 0) + (MODEL.global.barriers.parts_expensive ?? 0);
  // Barriers are only recorded for electrical items, so compare against electrical end-of-life items.
  const electricalEndOfLife = ITEMS.filter((i) => i.meta.kind === 'eee').reduce((n, i) => n + i.stats.counts[2], 0);
  return (
    <ChartCard
      title="Why repairs fail"
      description={
        <>
          Spare parts — missing or too expensive — explain <strong>{percent(parts / sum)}</strong> of the failed repairs
          where volunteers recorded a reason. Better product design and right-to-repair rules can tackle that directly.
        </>
      }
      table={{
        columns: ['Reason', 'Share', 'Items'],
        numeric: [1, 2],
        rows: entries.map(([id, n]) => [BARRIERS[id], percent(n / sum, 1), whole(n)]),
      }}
      footnote={`Reason recorded for ${whole(sum)} of the ${whole(electricalEndOfLife)} electrical items that were beyond repair.`}
    >
      <BarList
        label="Reasons items could not be repaired"
        data={entries.map(([id, n]) => ({ key: id, label: BARRIERS[id], value: n / sum, display: percent(n / sum), detail: `${whole(n)} items` }))}
      />
    </ChartCard>
  );
}

/** Short axis labels that fit under a column on a phone. */
const AGE_AXIS: Record<AgeBucket, string> = { '0-2': '<2', '2-5': '2–5', '5-10': '5–10', '10-20': '10–20', '20+': '20+' };

function AgeEffect() {
  const tallies = AGE_BUCKETS.map((bucket) => {
    const sum: Triple = [0, 0, 0];
    for (const item of ITEMS) {
      if (item.meta.kind !== 'eee') continue;
      const t = item.stats.age[bucket];
      if (t) {
        sum[0] += t[0];
        sum[1] += t[1];
        sum[2] += t[2];
      }
    }
    return { bucket, sum, p: normalize(sum) };
  });
  return (
    <ChartCard
      title="Does age matter?"
      description="Share of electrical items fixed on the spot, by age. Older isn’t hopeless — well-built classics often outlast their replacements."
      table={{
        columns: ['Age', 'Fixed on the spot', 'Fixed or fixable', 'Repairs'],
        numeric: [1, 2, 3],
        rows: tallies.map(({ bucket, sum, p }) => [AGE_LABELS[bucket], percent(p[0]), percent(p[0] + p[1]), whole(total(sum))]),
      }}
      footnote="Age in years. Age is recorded for about a third of repairs."
    >
      <Columns
        label="Share fixed on the spot by age"
        max={1}
        ticks={[0, 0.25, 0.5, 0.75, 1]}
        formatTick={(v) => percent(v)}
        data={tallies.map(({ bucket, sum, p }) => ({
          key: bucket,
          label: AGE_AXIS[bucket],
          value: p[0],
          display: percent(p[0]),
          detail: `${AGE_LABELS[bucket]} · ${whole(total(sum))} repairs`,
          labelled: true,
        }))}
      />
    </ChartCard>
  );
}

function Years() {
  const years = Object.entries(MODEL.global.byYear).filter(([, t]) => total(t) > 0);
  const counts = years.map(([, t]) => total(t));
  const peak = Math.max(...counts);
  const maxTick = Math.ceil(peak / 50_000) * 50_000;
  const ticks = Array.from({ length: maxTick / 50_000 + 1 }, (_, i) => i * 50_000);
  const last = years[years.length - 1]?.[0];
  return (
    <ChartCard
      title="Repairs logged per year"
      description="Community repair is growing fast — and so is the evidence behind these odds."
      table={{ columns: ['Year', 'Repairs'], numeric: [1], rows: years.map(([year, t]) => [year, whole(total(t))]) }}
      footnote={`${last} covers January to ${new Date(`${MODEL.global.lastEvent}T00:00:00Z`).toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} only.`}
    >
      <Columns
        label="Repair attempts per year"
        max={maxTick}
        ticks={ticks}
        formatTick={(v) => (v === 0 ? '0' : compact(v))}
        data={years.map(([year, t]) => ({
          key: year,
          label: `’${year.slice(2)}`,
          value: total(t),
          display: whole(total(t)),
          detail: year,
          labelled: total(t) === peak,
        }))}
      />
    </ChartCard>
  );
}

const SHORT_LABELS: Record<EvalVariant, string> = {
  global: 'Overall rate (baseline)',
  category: 'Category',
  'category+age': 'Category + age',
  'category+symptom': 'Category + symptom',
  full: 'Worth Fixing? (all three)',
};

function comparisonTable(variants: readonly VariantScores[]): TableSpec {
  return {
    columns: ['Model', 'Log loss ↓', 'AUC “fixed” ↑', 'Calibration error ↓'],
    numeric: [1, 2, 3],
    rows: variants.map((v) => [SHORT_LABELS[v.id], v.logLoss.toFixed(3), v.fixed.auc.toFixed(3), percent(v.ece, 1)]),
  };
}

function Accuracy() {
  const t = EVALUATION.test;
  const all = (id: string) => t.variants.find((v) => v.id === id);
  const eee = (id: string) => t.electricalVariants.find((v) => v.id === id);
  const full = all('full');
  const category = all('category');
  const eeeFull = eee('full');
  const eeeCategory = eee('category');
  const gain = full && category ? (category.logLoss - full.logLoss) / category.logLoss : Number.NaN;
  return (
    <section className="accuracy" aria-labelledby="accuracy-heading">
      <h2 id="accuracy-heading">How accurate are the odds?</h2>
      <p className="lede-small">
        We trained the model only on repairs before {t.testFrom} and then asked it to predict all{' '}
        <strong>{whole(t.testRows)}</strong> repairs from {t.testFrom} to {t.testTo} — events it had never seen.
      </p>
      <div className="kpi-row">
        <Kpi label="Held-out test repairs" value={compact(t.testRows)} note={`${t.testFrom.slice(0, 4)}–${t.testTo.slice(0, 4)}`} />
        <Kpi label="Calibration error" value={percent(full?.ece ?? Number.NaN, 1)} note="average gap between predicted and actual fix rates" />
        <Kpi
          label="Sharper with symptoms"
          value={`${eeeCategory?.fixed.auc.toFixed(2)} → ${eeeFull?.fixed.auc.toFixed(2)}`}
          note={`AUC on electrical items, category only → full model (${percent(gain, 1)} lower log loss overall)`}
        />
      </div>
      <div className="accuracy-grid">
        <ChartCard
          title="When we say X%, is it X%?"
          description="Each dot groups test repairs by the predicted chance of a fix. Dots on the diagonal mean the odds were spot on."
          table={{
            columns: ['Predicted range', 'Average predicted', 'Actually fixed', 'Repairs'],
            numeric: [1, 2, 3],
            rows: t.calibration.filter((b) => b.n > 0).map((b) => [`${percent(b.from)}–${percent(b.to)}`, percent(b.meanPredicted, 1), percent(b.observed, 1), whole(b.n)]),
          }}
        >
          <CalibrationPlot bins={t.calibration} label="Calibration of predicted fix chances on held-out repairs" />
        </ChartCard>
        <ChartCard
          title="Compared with simpler guesses"
          description="Adding the symptom does the heavy lifting; age adds a little. Repair is genuinely uncertain, so the aim is honest odds, not a yes/no oracle."
        >
          <h4 className="table-heading">All items</h4>
          <DataTable spec={comparisonTable(t.variants)} caption="Model comparison, all items" />
          <h4 className="table-heading">Electrical items only</h4>
          <DataTable spec={comparisonTable(t.electricalVariants)} caption="Model comparison, electrical items" />
        </ChartCard>
      </div>
    </section>
  );
}

export function DataPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle('The data — Worth Fixing?');
  useFocusHeading(heading, 'data');
  return (
    <div className="container data-page">
      <header className="page-header">
        <h1 ref={heading} tabIndex={-1}>
          What {whole(TOTALS.known)} repairs tell us
        </h1>
        <p className="lede">
          Every number in Worth Fixing? comes from repair attempts logged by volunteers at Repair Cafés, Restart Parties
          and similar events in {MODEL.global.countries} countries between {MODEL.global.firstEvent.slice(0, 4)} and{' '}
          {MODEL.global.lastEvent.slice(0, 4)}, published as open data by the Open Repair Alliance.
        </p>
      </header>

      <div className="kpi-row">
        <Kpi label="Repair attempts with a known outcome" value={whole(TOTALS.known)} note={`${whole(TOTALS.unknown)} more with no outcome recorded`} />
        <Kpi label="Fixed on the spot" value={percent(TOTALS.fixedShare)} note={`${percent(TOTALS.fixableShare)} fixed or fixable`} />
        <Kpi label="Kept in use (estimate)" value={mass(TOTALS.fixedWasteKg)} note="weight of the items fixed" />
        <Kpi label="CO₂e avoided (estimate)" value={mass(TOTALS.fixedCo2eKg)} note="vs. buying replacements" />
      </div>

      <h2 className="section-heading">What the repairs show</h2>
      <div className="chart-stack">
        <CategoryRates />
        <div className="chart-pair">
          <Barriers />
          <AgeEffect />
        </div>
        <Years />
      </div>

      <Accuracy />

      <section className="method" aria-labelledby="method-heading">
        <h2 id="method-heading">How it works</h2>
        <ol className="steps">
          <li>
            <strong>Open data in.</strong> {whole(MODEL.source.files.reduce((n, f) => n + f.rows, 0))} repair records from{' '}
            {MODEL.global.providers} organisations (Open Repair Data v0.3), pinned to an exact version and checksum.
          </li>
          <li>
            <strong>Symptoms from notes.</strong> Volunteers’ notes are matched to {SYMPTOM_IDS.length} symptoms with
            keyword rules in English, Dutch, German, French and Danish. Notes never leave the build script — the app only
            ships counts.
          </li>
          <li>
            <strong>Honest odds.</strong> Each estimate starts from the item’s overall record and is refined by symptom
            and age, blending small samples with broader data (m = {MODEL.smoothing} pseudo-repairs) so three lucky
            repairs never read as 100%.
          </li>
          <li>
            <strong>Tested on the future.</strong> Trained on older repairs, scored on {whole(EVALUATION.test.testRows)} newer
            ones. The full report is in <code>docs/EVAL.md</code>.
          </li>
        </ol>
        <h3>Limitations</h3>
        <ul className="limitations">
          <li>
            These are items people chose to bring to free repair events, fixed by volunteers. Odds describe that setting —
            a professional repairer or a confident DIYer may do better or worse.
          </li>
          <li>Symptoms in the data come from volunteers’ notes; in the app you pick them yourself.</li>
          <li>Weights and CO₂e savings are category averages, not measurements of your item.</li>
        </ul>
      </section>
    </div>
  );
}
