const wholeFormatter = new Intl.NumberFormat('en-US');
const compactFormatter = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** 0.623 → "62%" */
export function percent(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '–';
  return `${(value * 100).toFixed(digits)}%`;
}

/** 601544 → "601,544" */
export function whole(value: number): string {
  return wholeFormatter.format(Math.round(value));
}

/** 601544 → "601.5K" */
export function compact(value: number): string {
  return compactFormatter.format(value);
}

/** Mass in kilograms, switching to tonnes from 1,000 kg. */
export function mass(kg: number): string {
  if (!Number.isFinite(kg)) return '–';
  if (kg >= 1000) {
    const tonnes = kg / 1000;
    return `${tonnes >= 100 ? whole(tonnes) : tonnes.toFixed(1)} t`;
  }
  if (kg >= 10) return `${Math.round(kg)} kg`;
  if (kg >= 1) return `${kg.toFixed(1)} kg`;
  return `${Math.round(kg * 1000)} g`;
}

/**
 * Rounds proportions to whole percentages that add up to exactly 100 (largest-remainder method),
 * so the three parts of an outcome bar never read 58 + 20 + 21 = 99.
 */
export function roundShares(shares: readonly number[]): number[] {
  const sum = shares.reduce((a, b) => a + Math.max(0, b), 0);
  if (sum <= 0) return shares.map(() => 0);
  const raw = shares.map((s) => (Math.max(0, s) / sum) * 100);
  const floors = raw.map(Math.floor);
  let remaining = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of order) {
    if (remaining <= 0) break;
    floors[index] = (floors[index] ?? 0) + 1;
    remaining--;
  }
  return floors;
}

/** 0.62 → "about 6 in 10" */
export function inTen(probability: number): string {
  const n = Math.round(probability * 10);
  if (n <= 0) return 'fewer than 1 in 10';
  if (n >= 10) return 'almost all';
  return `about ${n} in 10`;
}
