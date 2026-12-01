import { ArrowDown, ArrowLeft, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ChipGroup, type ChipOption } from '../components/ChipGroup.tsx';
import { ItemIcon } from '../components/ItemIcon.tsx';
import { ItemSearch, symptomForItem } from '../components/ItemSearch.tsx';
import { ResultCard } from '../components/ResultCard.tsx';
import { ITEMS, MODEL, POPULAR_SLUGS, TOTALS, itemBySlug, symptomOptions, type Item } from '../data/index.ts';
import { useFocusHeading, usePageTitle } from '../hooks/usePage.ts';
import type { RepairLogApi } from '../hooks/useRepairLog.ts';
import { AGE_BUCKETS, AGE_LABELS, isAgeBucket, type AgeBucket } from '../lib/age.ts';
import { whole } from '../lib/format.ts';
import { fixablePercent, predict, verdictFor } from '../lib/model.ts';
import { navigate } from '../lib/router.ts';
import { SYMPTOMS, isSymptomId, type SymptomId } from '../lib/symptoms.ts';

export const HOME_TITLE = 'Worth Fixing? — repair odds from 600,000 real repairs';

/** How long the describe box waits after the last keystroke before matching a symptom. */
const DESCRIBE_DELAY_MS = 450;

const openItem = (slug: string, symptom: SymptomId | null = null): void => navigate('check', { item: slug, symptom });

function ItemButton({ item }: { item: Item }) {
  return (
    <li>
      <button type="button" className="item-button" onClick={() => openItem(item.meta.slug)}>
        <span className="item-button-icon">
          <ItemIcon icon={item.meta.icon} />
        </span>
        <span className="item-button-label">{item.meta.label}</span>
        <span className="item-button-odds">{fixablePercent(predict(MODEL, item.stats).probs)}% fixable</span>
      </button>
    </li>
  );
}

function Home() {
  usePageTitle(HOME_TITLE);
  const [showAll, setShowAll] = useState(false);
  const popular = POPULAR_SLUGS.map((slug) => itemBySlug(slug)).filter((i): i is Item => i !== undefined);
  const electrical = ITEMS.filter((i) => i.meta.kind === 'eee').sort((a, b) => a.meta.label.localeCompare(b.meta.label));
  const unpowered = ITEMS.filter((i) => i.meta.kind === 'unpowered');

  return (
    <div className="container home">
      <section className="hero">
        <p className="eyebrow">Free · no sign-up · no tracking</p>
        <h1>Broken? Don’t bin it yet.</h1>
        <p className="lede">
          See the odds of fixing it, learned from <strong>{whole(TOTALS.known)}</strong> real repair attempts at
          community repair events in {MODEL.global.countries} countries.
        </p>
        <ItemSearch onSelect={(slug, symptom) => openItem(slug, symptom)} autoFocus />
      </section>

      <section aria-labelledby="popular-heading">
        <h2 id="popular-heading" className="section-label">
          Popular items
        </h2>
        <ul className="item-grid">
          {popular.map((item) => (
            <ItemButton key={item.meta.slug} item={item} />
          ))}
        </ul>
        <button type="button" className="text-button show-all" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
          <ChevronDown size={16} aria-hidden="true" className={showAll ? 'flip' : undefined} />
          {showAll ? 'Hide the full list' : `Browse all ${ITEMS.length} item types`}
        </button>
        {showAll && (
          <div className="all-items">
            <h3 className="section-label">Electrical</h3>
            <ul className="item-grid compact">
              {electrical.map((item) => (
                <ItemButton key={item.meta.slug} item={item} />
              ))}
            </ul>
            <h3 className="section-label">Non-electric</h3>
            <ul className="item-grid compact">
              {unpowered.map((item) => (
                <ItemButton key={item.meta.slug} item={item} />
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="how" aria-labelledby="how-heading">
        <h2 id="how-heading" className="section-label">
          How it works
        </h2>
        <ol className="steps">
          <li>
            <strong>Tell us what’s broken.</strong> Pick the item, the symptom and roughly how old it is.
          </li>
          <li>
            <strong>See honest odds.</strong> We show how often items like yours were fixed by volunteers at Repair
            Cafés and Restart Parties — and why the rest couldn’t be.
          </li>
          <li>
            <strong>Get it fixed.</strong> Safe first checks, guides and your nearest repair events. Log what you did in
            “My repairs”.
          </li>
        </ol>
      </section>
    </div>
  );
}

interface DescribeBoxProps {
  item: Item;
  symptom: SymptomId | null;
  onSymptom: (symptom: SymptomId | null) => void;
}

/**
 * Free-text symptom entry. Matching waits until typing pauses (so half-typed words don't count), and
 * if the text stops matching, the box undoes its own choice and restores what was selected before.
 */
function DescribeBox({ item, symptom, onSymptom }: DescribeBoxProps) {
  const [text, setText] = useState('');
  const [matched, setMatched] = useState<SymptomId | null>(null);
  const applied = useRef<{ symptom: SymptomId; previous: SymptomId | null } | null>(null);
  const latest = useRef({ symptom, onSymptom });
  latest.current = { symptom, onSymptom };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const found = symptomForItem(text, item);
      const current = latest.current.symptom;
      const mine = applied.current;
      setMatched(found);
      if (found && found !== current) {
        // Remember what the user had chosen before the box first took over.
        applied.current = { symptom: found, previous: mine && current === mine.symptom ? mine.previous : current };
        latest.current.onSymptom(found);
      } else if (!found && mine && current === mine.symptom) {
        applied.current = null;
        latest.current.onSymptom(mine.previous);
      }
    }, DESCRIBE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text, item]);

  return (
    <div className="describe">
      <label htmlFor="describe-input">Or describe it in your own words</label>
      <input
        id="describe-input"
        type="text"
        autoComplete="off"
        placeholder="e.g. “it smells of burning and won't start”"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p className="fine-print" aria-live="polite">
        {matched
          ? `Matched: ${SYMPTOMS[matched].label}`
          : text.trim().length > 3
            ? 'No symptom recognised yet — pick one above, or leave it on “Not sure”.'
            : 'Understands English, Dutch, German, French and Danish.'}
      </p>
    </div>
  );
}

function ItemView({ item, symptom, age, log }: { item: Item; symptom: SymptomId | null; age: AgeBucket | null; log: RepairLogApi }) {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle(`${item.meta.label} — Worth Fixing?`);
  useFocusHeading(heading, item.meta.slug);

  const options = symptomOptions(item);
  const selected = options.find((o) => o.id === symptom);
  const prediction = predict(MODEL, item.stats, { symptom, age });
  const update = (patch: { symptom?: SymptomId | null; age?: AgeBucket | null }): void =>
    navigate(
      'check',
      {
        item: item.meta.slug,
        symptom: patch.symptom === undefined ? symptom : patch.symptom,
        age: patch.age === undefined ? age : patch.age,
      },
      true,
    );

  const symptomChips: Array<ChipOption<SymptomId>> = [
    { value: null, label: 'Not sure' },
    ...options.map((o) => ({ value: o.id, label: SYMPTOMS[o.id].label })),
  ];
  const ageChips: Array<ChipOption<AgeBucket>> = [
    { value: null, label: 'Not sure' },
    ...AGE_BUCKETS.map((bucket) => ({ value: bucket, label: AGE_LABELS[bucket] })),
  ];

  return (
    <div className="container item-view">
      <button type="button" className="text-button back" onClick={() => navigate('check')}>
        <ArrowLeft size={16} aria-hidden="true" /> Choose another item
      </button>
      <div className="item-layout">
        <section className="panel item-inputs" aria-labelledby="item-heading">
          <div className="item-heading">
            <span className="item-heading-icon">
              <ItemIcon icon={item.meta.icon} size={28} />
            </span>
            <div>
              <h1 id="item-heading" ref={heading} tabIndex={-1}>
                {item.meta.label}
              </h1>
              <p className="item-examples">{item.meta.examples}</p>
            </div>
          </div>

          {options.length > 0 ? (
            <fieldset className="question">
              <legend>What’s wrong with it?</legend>
              <ChipGroup label="Symptom" options={symptomChips} value={symptom} onChange={(value) => update({ symptom: value })} />
              {symptom && (
                <p className="fine-print chip-hint">
                  {SYMPTOMS[symptom].hint}
                  {selected ? ` · ${whole(selected.repairs)} repairs in the data` : ''}
                </p>
              )}
              <DescribeBox key={item.meta.slug} item={item} symptom={symptom} onSymptom={(value) => update({ symptom: value })} />
            </fieldset>
          ) : (
            <p className="fine-print question">
              Repair notes for non-electric items are too varied to split by symptom, so these odds cover every kind of
              fault — tears, zips, wobbly joints, punctures and more.
            </p>
          )}

          <fieldset className="question">
            <legend>How old is it?</legend>
            <ChipGroup label="Age" options={ageChips} value={age} onChange={(value) => update({ age: value })} />
          </fieldset>

          <div className="mobile-summary">
            <span>
              <strong>{fixablePercent(prediction.probs)}%</strong> chance it can be fixed · {verdictFor(prediction.probs).title}
            </span>
            <button
              type="button"
              className="text-button"
              onClick={() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              See why <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>
        </section>

        <ResultCard key={item.meta.slug} item={item} symptom={symptom} age={age} log={log} />
      </div>
    </div>
  );
}

export function CheckPage({ params, log }: { params: URLSearchParams; log: RepairLogApi }) {
  const item = itemBySlug(params.get('item'));
  if (!item) return <Home />;
  const requested = params.get('symptom');
  const symptom = isSymptomId(requested) && symptomOptions(item).some((o) => o.id === requested) ? requested : null;
  const rawAge = params.get('age');
  const age = isAgeBucket(rawAge) ? rawAge : null;
  return <ItemView item={item} symptom={symptom} age={age} log={log} />;
}
