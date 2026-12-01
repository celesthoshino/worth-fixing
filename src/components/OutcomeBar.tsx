import { roundShares } from '../lib/format.ts';
import { OUTCOMES, OUTCOME_LABELS, type Triple } from '../lib/outcomes.ts';
import { TipContent, useTooltip } from './charts/Tooltip.tsx';

/** A part narrower than this (in %) is too small for its label, which then moves to the legend. */
const MIN_LABELLED_SHARE = 12;

/** The three outcomes as one tall segmented bar with a legend (shares always add up to 100%). */
export function OutcomeBar({ probs, label }: { probs: Triple; label: string }) {
  const { ref, bind, node } = useTooltip();
  const shares = roundShares(probs);
  const parts = OUTCOMES.map((outcome, i) => ({ outcome, share: shares[i] ?? 0 }));
  const description = parts.map((p) => `${OUTCOME_LABELS[p.outcome]} ${p.share}%`).join(', ');

  return (
    <div className="outcome" ref={ref}>
      <div className="outcome-bar" role="img" aria-label={`${label}: ${description}`}>
        {parts
          .filter((p) => p.share > 0)
          .map((p) => (
            <span
              key={p.outcome}
              className={`seg seg-${p.outcome}`}
              style={{ flexGrow: p.share }}
              {...bind(<TipContent value={`${p.share}%`} label={OUTCOME_LABELS[p.outcome]} swatch={`key-${p.outcome}`} />)}
            >
              {p.share >= MIN_LABELLED_SHARE && <span className="seg-label">{p.share}%</span>}
            </span>
          ))}
      </div>
      <ul className="legend">
        {parts.map((p) => (
          <li key={p.outcome}>
            <span className={`swatch seg-${p.outcome}`} aria-hidden="true" />
            {OUTCOME_LABELS[p.outcome]}
            {p.share < MIN_LABELLED_SHARE && <strong className="legend-value">{p.share}%</strong>}
          </li>
        ))}
      </ul>
      {node}
    </div>
  );
}

/** Thin 8px version for lists, where the figures sit beside the bar. */
export function ThinOutcomeBar({ probs }: { probs: Triple }) {
  const shares = roundShares(probs);
  return (
    <span className="thin-bar" aria-hidden="true">
      {OUTCOMES.map((outcome, i) =>
        (shares[i] ?? 0) > 0 ? <span key={outcome} className={`seg seg-${outcome}`} style={{ flexGrow: shares[i] }} /> : null,
      )}
    </span>
  );
}

export function OutcomeLegend() {
  return (
    <ul className="legend legend-inline" aria-label="Legend">
      {OUTCOMES.map((outcome) => (
        <li key={outcome}>
          <span className={`swatch seg-${outcome}`} aria-hidden="true" />
          {OUTCOME_LABELS[outcome]}
        </li>
      ))}
    </ul>
  );
}
