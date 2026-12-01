/** Scoring rules for probabilistic predictions of repair outcomes. */
import type { CalibrationBin, Scores } from '../src/lib/evaluation.ts';
import type { Triple } from '../src/lib/outcomes.ts';

export type { CalibrationBin, Scores } from '../src/lib/evaluation.ts';

const EPSILON = 1e-12;

/**
 * Area under the ROC curve via the rank-sum (Mann–Whitney U) formulation, with tied scores sharing
 * their average rank. Returns NaN when only one class is present.
 */
export function auc(scores: ArrayLike<number>, labels: ArrayLike<number>): number {
  const n = scores.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (scores[a] ?? 0) - (scores[b] ?? 0));
  let positives = 0;
  let rankSumPositives = 0;
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && scores[order[j + 1] ?? 0] === scores[order[i] ?? 0]) j++;
    const averageRank = (i + j + 2) / 2; // ranks are 1-based
    for (let k = i; k <= j; k++) {
      if (labels[order[k] ?? 0] === 1) {
        positives++;
        rankSumPositives += averageRank;
      }
    }
    i = j + 1;
  }
  const negatives = n - positives;
  if (positives === 0 || negatives === 0) return Number.NaN;
  return (rankSumPositives - (positives * (positives + 1)) / 2) / (positives * negatives);
}

/** Groups predictions into equal-width probability bins and compares them with observed frequencies. */
export function calibration(predicted: ArrayLike<number>, labels: ArrayLike<number>, bins = 10): CalibrationBin[] {
  const sums = Array.from({ length: bins }, () => ({ n: 0, predicted: 0, observed: 0 }));
  for (let i = 0; i < predicted.length; i++) {
    const p = predicted[i] ?? 0;
    const index = Math.min(bins - 1, Math.max(0, Math.floor(p * bins)));
    const bin = sums[index];
    if (!bin) continue;
    bin.n++;
    bin.predicted += p;
    bin.observed += labels[i] ?? 0;
  }
  return sums.map((s, index) => ({
    from: index / bins,
    to: (index + 1) / bins,
    n: s.n,
    meanPredicted: s.n ? s.predicted / s.n : Number.NaN,
    observed: s.n ? s.observed / s.n : Number.NaN,
  }));
}

/** Expected calibration error: bin-size-weighted mean |predicted − observed|. */
export function expectedCalibrationError(bins: readonly CalibrationBin[]): number {
  const n = bins.reduce((sum, b) => sum + b.n, 0);
  if (n === 0) return Number.NaN;
  return bins.reduce((sum, b) => (b.n ? sum + (b.n / n) * Math.abs(b.meanPredicted - b.observed) : sum), 0);
}

/** Collects predictions one row at a time and computes all scores at the end. */
export class ScoreAccumulator {
  private logLossSum = 0;
  private brierSum = 0;
  private readonly pFixed: number[] = [];
  private readonly yFixed: number[] = [];
  private readonly pFixable: number[] = [];
  private readonly yFixable: number[] = [];

  add(p: Triple, outcome: 0 | 1 | 2): void {
    this.logLossSum -= Math.log(Math.max(p[outcome], EPSILON));
    for (let k = 0; k < 3; k++) {
      const target = k === outcome ? 1 : 0;
      this.brierSum += ((p[k] ?? 0) - target) ** 2;
    }
    this.pFixed.push(p[0]);
    this.yFixed.push(outcome === 0 ? 1 : 0);
    this.pFixable.push(p[0] + p[1]);
    this.yFixable.push(outcome === 2 ? 0 : 1);
  }

  result(): Scores {
    const n = this.pFixed.length;
    const binaryBrier = (p: number[], y: number[]): number =>
      p.reduce((sum, value, i) => sum + (value - (y[i] ?? 0)) ** 2, 0) / Math.max(1, n);
    const bins = calibration(this.pFixed, this.yFixed);
    return {
      n,
      logLoss: this.logLossSum / Math.max(1, n),
      brier: this.brierSum / Math.max(1, n),
      fixed: { brier: binaryBrier(this.pFixed, this.yFixed), auc: auc(this.pFixed, this.yFixed) },
      fixable: { brier: binaryBrier(this.pFixable, this.yFixable), auc: auc(this.pFixable, this.yFixable) },
      calibration: bins,
      ece: expectedCalibrationError(bins),
    };
  }
}
