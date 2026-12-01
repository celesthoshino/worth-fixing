import { TipContent, useTooltip } from './Tooltip.tsx';

export interface ColumnDatum {
  key: string;
  label: string;
  value: number;
  display: string;
  detail?: string;
  /** Print the value on the cap (use sparingly). */
  labelled?: boolean;
}

interface ColumnsProps {
  data: readonly ColumnDatum[];
  label: string;
  /** Axis maximum and gridline values, in data units. */
  max: number;
  ticks: readonly number[];
  formatTick: (value: number) => string;
  height?: number;
}

/** Vertical columns on one baseline with hairline gridlines, for ordered categories and years. */
export function Columns({ data, label, max, ticks, formatTick, height = 180 }: ColumnsProps) {
  const { ref, bind, node } = useTooltip();
  return (
    <div className="columns" ref={ref}>
      <div className="columns-plot" style={{ height }}>
        <div className="columns-grid" aria-hidden="true">
          {ticks.map((tick) => (
            <div key={tick} className="gridline" style={{ bottom: `${(tick / max) * 100}%` }}>
              <span>{formatTick(tick)}</span>
            </div>
          ))}
        </div>
        <ul className="columns-bars" aria-label={label}>
          {data.map((d) => (
            <li key={d.key} className="column-slot">
              <span
                className="column"
                style={{ height: `${Math.max(0.5, (d.value / max) * 100)}%` }}
                tabIndex={0}
                role="img"
                aria-label={`${d.label}: ${d.display}${d.detail ? ` (${d.detail})` : ''}`}
                {...bind(<TipContent value={d.display} label={d.label} detail={d.detail} swatch="key-series" />)}
              >
                {d.labelled && <span className="column-value">{d.display}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="columns-axis" aria-hidden="true">
        {data.map((d) => (
          <li key={d.key}>{d.label}</li>
        ))}
      </ul>
      {node}
    </div>
  );
}
