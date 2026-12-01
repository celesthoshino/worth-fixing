import { Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { ItemIcon } from '../components/ItemIcon.tsx';
import { itemBySlug } from '../data/index.ts';
import { useFocusHeading, usePageTitle } from '../hooks/usePage.ts';
import type { RepairLogApi } from '../hooks/useRepairLog.ts';
import { AGE_LABELS } from '../lib/age.ts';
import { mass, percent } from '../lib/format.ts';
import { PLANS, summarize, type LogEntry } from '../lib/repairLog.ts';
import { buildHash } from '../lib/router.ts';
import { SYMPTOMS } from '../lib/symptoms.ts';

function Entry({ entry, log }: { entry: LogEntry; log: RepairLogApi }) {
  const item = itemBySlug(entry.slug);
  if (!item) return null;
  const details = [entry.symptom ? SYMPTOMS[entry.symptom].label : null, entry.age ? AGE_LABELS[entry.age] : null].filter(Boolean);
  const date = new Date(entry.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const asked = entry.plan !== 'replace';
  return (
    <li className="log-entry">
      <span className="item-heading-icon">
        <ItemIcon icon={item.meta.icon} />
      </span>
      <div className="log-main">
        <p className="log-title">
          <a href={buildHash('check', { item: entry.slug, symptom: entry.symptom, age: entry.age })}>{item.meta.label}</a>
          {details.length > 0 && <span className="log-details"> · {details.join(' · ')}</span>}
        </p>
        <p className="log-meta">
          {date} · {PLANS[entry.plan]} · {percent(entry.odds)} chance it was fixable
        </p>
        {asked && (
          <div className="log-outcome" role="group" aria-label={`Did the ${item.meta.label.toLowerCase()} repair work?`}>
            <span>Did it work?</span>
            <button type="button" className="chip" aria-pressed={entry.outcome === 'fixed'} onClick={() => log.setOutcome(entry.id, entry.outcome === 'fixed' ? null : 'fixed')}>
              Fixed it
            </button>
            <button type="button" className="chip" aria-pressed={entry.outcome === 'not-fixed'} onClick={() => log.setOutcome(entry.id, entry.outcome === 'not-fixed' ? null : 'not-fixed')}>
              Couldn’t fix it
            </button>
          </div>
        )}
      </div>
      <button type="button" className="icon-button" onClick={() => log.remove(entry.id)} aria-label={`Remove ${item.meta.label} from My repairs`}>
        <Trash2 size={18} aria-hidden="true" />
      </button>
    </li>
  );
}

export function LogPage({ log }: { log: RepairLogApi }) {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle('My repairs — Worth Fixing?');
  useFocusHeading(heading, 'log');
  const summary = summarize(log.entries);
  const resolved = log.entries.filter((e) => e.outcome !== null);
  const predicted = resolved.reduce((sum, e) => sum + e.odds, 0) / Math.max(1, resolved.length);
  const actual = resolved.filter((e) => e.outcome === 'fixed').length / Math.max(1, resolved.length);

  return (
    <div className="container log-page">
      <header className="page-header">
        <h1 ref={heading} tabIndex={-1}>
          My repairs
        </h1>
        <p className="lede">Your decisions and results. Stored only in this browser — nothing is sent anywhere.</p>
      </header>

      {log.entries.length === 0 ? (
        <div className="empty-state">
          <p>Nothing here yet. Check a broken item, then tell us what you plan to do with it.</p>
          <a className="button button-primary" href="#/check">
            Check an item
          </a>
        </div>
      ) : (
        <>
          <div className="kpi-row">
            <div className="kpi">
              <p className="kpi-label">Items checked</p>
              <p className="kpi-value">{summary.checked}</p>
            </div>
            <div className="kpi">
              <p className="kpi-label">Fixed</p>
              <p className="kpi-value">{summary.fixed}</p>
            </div>
            <div className="kpi">
              <p className="kpi-label">Kept out of the bin</p>
              <p className="kpi-value">{mass(summary.wasteKg)}</p>
            </div>
            <div className="kpi">
              <p className="kpi-label">CO₂e avoided</p>
              <p className="kpi-value">{mass(summary.co2eKg)}</p>
            </div>
          </div>
          {resolved.length >= 3 && (
            <p className="insight">
              For the {resolved.length} repairs you reported back on, we gave an average {percent(predicted)} chance it was
              fixable — and you fixed {percent(actual)}.
            </p>
          )}
          <ul className="log-list">
            {log.entries.map((entry) => (
              <Entry key={entry.id} entry={entry} log={log} />
            ))}
          </ul>
          <button
            type="button"
            className="text-button danger"
            onClick={() => {
              if (window.confirm('Remove every item from My repairs?')) log.clear();
            }}
          >
            Clear all
          </button>
        </>
      )}
    </div>
  );
}
