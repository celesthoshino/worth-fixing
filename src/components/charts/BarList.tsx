import { TipContent, useTooltip } from './Tooltip.tsx';

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Formatted value shown at the bar tip. */
  display: string;
  detail?: string;
}

/** Ranked horizontal bars in one hue, values at the tip (part-to-whole or magnitude comparisons). */
export function BarList({ data, label, max }: { data: readonly BarDatum[]; label: string; max?: number }) {
  const { ref, bind, node } = useTooltip();
  const top = max ?? Math.max(...data.map((d) => d.value), Number.EPSILON);
  return (
    <div className="bar-list" ref={ref}>
      <ul aria-label={label}>
        {data.map((d) => (
          <li key={d.key} className="bar-row">
            <span className="bar-label">{d.label}</span>
            <span className="bar-track">
              <span
                className="bar"
                // Proportional to the space left after the value label, so no bar is ever clamped.
                style={{ width: `calc((100% - 3.5rem) * ${Math.max(0.005, d.value / top)})` }}
                tabIndex={0}
                role="img"
                aria-label={`${d.label}: ${d.display}${d.detail ? ` (${d.detail})` : ''}`}
                {...bind(<TipContent value={d.display} label={d.label} detail={d.detail} swatch="key-series" />)}
              />
              <span className="bar-value">{d.display}</span>
            </span>
          </li>
        ))}
      </ul>
      {node}
    </div>
  );
}
