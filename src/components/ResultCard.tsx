import { ArrowRight, Check, ChevronDown, ExternalLink, Leaf, Link2, ShieldAlert, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MODEL, type Item } from '../data/index.ts';
import type { RepairLogApi } from '../hooks/useRepairLog.ts';
import { AGE_LABELS, type AgeBucket } from '../lib/age.ts';
import { repairImpact } from '../lib/categories.ts';
import { mass, percent, whole } from '../lib/format.ts';
import { HELP_LINKS } from '../lib/help.ts';
import { fixablePercent, predict, verdictFor, type Prediction } from '../lib/model.ts';
import { BARRIERS, total, type BarrierId } from '../lib/outcomes.ts';
import { PLANS, type Plan } from '../lib/repairLog.ts';
import { SYMPTOMS, type SymptomId } from '../lib/symptoms.ts';
import { safetyRulesFor, tipsFor } from '../lib/tips.ts';
import { BarList } from './charts/BarList.tsx';
import { OutcomeBar } from './OutcomeBar.tsx';

/** Below this many exact matches we say plainly that the estimate leans on broader data. */
const SMALL_SAMPLE = 200;
/** Barrier breakdowns are only shown with at least this many recorded reasons. */
const MIN_BARRIERS = 30;

export function basisText(item: Item, symptom: SymptomId | null, age: AgeBucket | null, p: Prediction): string {
  const what = item.meta.plural;
  const usesSymptom = p.basis === 'category+symptom' || p.basis === 'category+symptom+age';
  const usesAge = p.basis === 'category+age' || p.basis === 'category+symptom+age';
  const symptomPart = usesSymptom && symptom ? ` described as “${SYMPTOMS[symptom].label.toLowerCase()}”` : '';
  const agePart = usesAge && age ? ` aged ${AGE_LABELS[age].toLowerCase()}` : '';

  if (p.basis !== 'category' && p.exactMatches === 0) {
    const details = [usesSymptom ? 'the symptom' : null, usesAge ? 'the age' : null].filter(Boolean).join(' and ');
    return `No recorded repair matches every detail, so this estimate starts from all ${whole(p.categoryTotal)} repairs of ${what} and adjusts for ${details}.`;
  }

  const joiner = symptomPart && agePart ? ',' : '';
  let text = `Based on ${whole(p.exactMatches)} repair attempts on ${what}${symptomPart}${joiner}${agePart}.`;
  if (p.basis !== 'category' && p.exactMatches < SMALL_SAMPLE) {
    text += ` That’s a small sample, so it’s blended with what all ${whole(p.categoryTotal)} repairs of ${what} show.`;
  }
  return text;
}

interface ResultCardProps {
  item: Item;
  symptom: SymptomId | null;
  age: AgeBucket | null;
  log: RepairLogApi;
}

interface SavedPlan {
  /** The check (item + symptom + age) this plan was saved for. */
  key: string;
  id: string;
  plan: Plan;
}

export function ResultCard({ item, symptom, age, log }: ResultCardProps) {
  const { meta, stats } = item;
  const checkKey = `${meta.slug}|${symptom ?? ''}|${age ?? ''}`;
  const [saved, setSaved] = useState<SavedPlan | null>(null);
  const [copied, setCopied] = useState<{ key: string; ok: boolean } | null>(null);
  const savedHere = saved?.key === checkKey ? saved : null;
  const copiedHere = copied?.key === checkKey ? copied : null;

  const prediction = useMemo(() => predict(MODEL, stats, { symptom, age }), [stats, symptom, age]);
  const average = useMemo(() => predict(MODEL, stats, {}), [stats]);
  const fixable = fixablePercent(prediction.probs);
  const averageFixable = fixablePercent(average.probs);
  const difference = fixable - averageFixable;
  const verdict = verdictFor(prediction.probs);
  const impact = repairImpact(meta);
  const refined = prediction.basis !== 'category';

  const barrierEntries = (Object.entries(stats.barriers) as Array<[BarrierId, number]>).sort((a, b) => b[1] - a[1]);
  const barrierTotal = barrierEntries.reduce((sum, [, n]) => sum + n, 0);

  const choosePlan = (plan: Plan): void => {
    if (savedHere) {
      log.setPlan(savedHere.id, plan);
      setSaved({ ...savedHere, plan });
      return;
    }
    const created = log.add({ slug: meta.slug, symptom, age, plan, odds: fixable / 100 });
    setSaved({ key: checkKey, id: created.id, plan });
  };

  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied({ key: checkKey, ok: true });
    } catch {
      setCopied({ key: checkKey, ok: false });
    }
  };

  return (
    <article className="result-card" id="result" aria-labelledby="result-heading">
      <div className="result-top" aria-live="polite" aria-atomic="true">
        <p className={`verdict verdict-${verdict.key}`}>
          {verdict.key === 'long' ? <ShieldAlert size={16} aria-hidden="true" /> : <Wrench size={16} aria-hidden="true" />}
          <span id="result-heading">{verdict.title}</span>
        </p>
        <p className="hero-figure">
          {fixable}%<span className="hero-caption">chance it can be fixed</span>
        </p>
        <p className="verdict-advice">{verdict.advice}</p>
      </div>

      <OutcomeBar probs={prediction.probs} label={`Outcomes for ${meta.plural}`} />

      <p className="basis">{basisText(item, symptom, age, prediction)}</p>
      {refined && (
        <p className="comparison">
          All {meta.plural}: {averageFixable}% fixable
          {difference !== 0 && (
            <span className={difference > 0 ? 'delta-up' : 'delta-down'}>
              {' '}
              ({difference > 0 ? '+' : '−'}
              {Math.abs(difference)} points for yours)
            </span>
          )}
        </p>
      )}

      {impact && (
        <section className="result-section impact">
          <h2>
            <Leaf size={18} aria-hidden="true" /> What a repair saves
          </h2>
          <p>
            Fixing it keeps about <strong>{mass(impact.wasteKg)}</strong> out of the waste stream
            {impact.co2eKg != null && (
              <>
                {' '}
                and avoids about <strong>{mass(impact.co2eKg)} CO₂e</strong> from making a replacement
              </>
            )}
            .
          </p>
          <p className="fine-print">
            {meta.lcaNote ?? `Restart Project average for “${meta.lca?.source}”.`} Assumes a repair avoids half of a new
            product’s manufacturing footprint.
          </p>
        </section>
      )}

      {barrierTotal >= MIN_BARRIERS && (
        <section className="result-section">
          <h2>When {meta.plural} couldn’t be fixed, why?</h2>
          <BarList
            label={`Reasons ${meta.plural} could not be repaired`}
            data={barrierEntries.map(([id, n]) => ({
              key: id,
              label: BARRIERS[id],
              value: n / barrierTotal,
              display: percent(n / barrierTotal),
              detail: `${whole(n)} items`,
            }))}
          />
          <p className="fine-print">
            Reason recorded for {whole(barrierTotal)} of the {whole(stats.counts[2])} {meta.plural} that were beyond repair.
          </p>
        </section>
      )}

      <section className="result-section">
        <h2>Try this first</h2>
        <ul className="tips">
          {tipsFor(symptom, meta).map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <details className="safety">
          <summary>
            <ShieldAlert size={16} aria-hidden="true" /> Stay safe
            <ChevronDown size={16} aria-hidden="true" className="summary-chevron" />
          </summary>
          <ul>
            {safetyRulesFor(meta).map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </details>
      </section>

      <section className="result-section">
        <h2>Get it fixed</h2>
        <ul className="help-links">
          {HELP_LINKS.map((link) => (
            <li key={link.id}>
              <a href={link.href(meta.label)} target="_blank" rel="noopener noreferrer">
                <span className="help-title">
                  {link.title} <ExternalLink size={14} aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </span>
                <span className="help-description">{link.description}</span>
                <span className="help-region">{link.region}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="result-section plan">
        <h2>What will you do?</h2>
        <div className="plan-buttons">
          {(Object.keys(PLANS) as Plan[]).map((plan) => (
            <button
              key={plan}
              type="button"
              className={plan === 'replace' ? 'button button-quiet' : 'button button-secondary'}
              aria-pressed={savedHere?.plan === plan}
              onClick={() => choosePlan(plan)}
            >
              {savedHere?.plan === plan && <Check size={16} aria-hidden="true" />}
              {PLANS[plan]}
            </button>
          ))}
        </div>
        <p className="plan-status" role="status">
          {savedHere && (
            <>
              Saved to <a href="#/log">My repairs</a>
              {savedHere.plan === 'replace'
                ? ' — please recycle the old one properly.'
                : ' — come back and tell us if it worked.'}{' '}
              {!log.persisted && '(Your browser is blocking storage, so it will be forgotten when you close this tab.)'}
            </>
          )}
        </p>
      </section>

      <div className="result-footer">
        <button type="button" className="text-button" onClick={() => void copyLink()}>
          <Link2 size={16} aria-hidden="true" /> {copiedHere?.ok ? 'Link copied' : 'Copy a link to these odds'}
        </button>
        {copiedHere && !copiedHere.ok && <span className="fine-print">Copy failed — use your address bar instead.</span>}
        <a className="text-button" href="#/data">
          How we calculate this <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="sr-only">{`Totals: ${whole(total(stats.counts))} repairs of ${meta.plural} in the data.`}</p>
    </article>
  );
}
