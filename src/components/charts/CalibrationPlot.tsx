import type { CalibrationBin } from '../../lib/evaluation.ts';
import { percent, whole } from '../../lib/format.ts';
import { TipContent, useTooltip } from './Tooltip.tsx';

const SIZE = 320;
const PAD = { left: 46, right: 14, top: 14, bottom: 44 };
const TICKS = [0, 0.25, 0.5, 0.75, 1];
/** Bins with fewer test repairs than this are too noisy to plot. */
const MIN_BIN = 50;

const x = (p: number): number => PAD.left + p * (SIZE - PAD.left - PAD.right);
const y = (p: number): number => SIZE - PAD.bottom - p * (SIZE - PAD.top - PAD.bottom);

/** Predicted vs. actual "fixed" rate on held-out repairs; points on the diagonal are perfectly calibrated. */
export function CalibrationPlot({ bins, label }: { bins: readonly CalibrationBin[]; label: string }) {
  const { ref, bind, node } = useTooltip();
  const points = bins.filter((b) => b.n >= MIN_BIN && Number.isFinite(b.meanPredicted) && Number.isFinite(b.observed));
  const path = points.map((b, i) => `${i === 0 ? 'M' : 'L'}${x(b.meanPredicted).toFixed(1)},${y(b.observed).toFixed(1)}`).join(' ');

  return (
    <div className="calibration" ref={ref}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label={label}>
        <g className="grid" aria-hidden="true">
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={x(0)} x2={x(1)} y1={y(t)} y2={y(t)} />
              <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(1)} />
              <text x={x(0) - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {percent(t)}
              </text>
              <text x={x(t)} y={y(0) + 18} textAnchor="middle">
                {percent(t)}
              </text>
            </g>
          ))}
        </g>
        <line className="axis" x1={x(0)} x2={x(1)} y1={y(0)} y2={y(0)} aria-hidden="true" />
        <line className="diagonal" x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} aria-hidden="true" />
        {/* Below the diagonal, where no points sit (observed rates run slightly above predictions). */}
        <text
          className="diagonal-label"
          transform={`translate(${x(0.66)} ${y(0.58)}) rotate(-45)`}
          textAnchor="middle"
          aria-hidden="true"
        >
          perfect calibration
        </text>
        <path className="calibration-line" d={path} aria-hidden="true" />
        {points.map((b) => {
          const content = (
            <TipContent
              value={`${percent(b.observed)} actually fixed`}
              label={`Predicted ${percent(b.from)}–${percent(b.to)} (avg ${percent(b.meanPredicted)})`}
              detail={`${whole(b.n)} test repairs`}
              swatch="key-series"
            />
          );
          return (
            <g key={b.from}>
              <circle className="calibration-dot" cx={x(b.meanPredicted)} cy={y(b.observed)} r={4.5} aria-hidden="true" />
              <circle
                className="hit"
                cx={x(b.meanPredicted)}
                cy={y(b.observed)}
                r={13}
                tabIndex={0}
                role="img"
                aria-label={`Predicted about ${percent(b.meanPredicted)}, actually fixed ${percent(b.observed)}, ${whole(b.n)} repairs`}
                {...bind(content)}
              />
            </g>
          );
        })}
        <text className="axis-title" x={(x(0) + x(1)) / 2} y={SIZE - 6} textAnchor="middle">
          Predicted chance of a fix
        </text>
        <text className="axis-title" transform={`translate(12 ${(y(0) + y(1)) / 2}) rotate(-90)`} textAnchor="middle">
          Actually fixed
        </text>
      </svg>
      {node}
    </div>
  );
}
