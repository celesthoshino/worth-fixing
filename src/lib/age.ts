/** Product-age buckets used by the model. Boundaries are in years, lower bound inclusive. */
export const AGE_BUCKETS = ['0-2', '2-5', '5-10', '10-20', '20+'] as const;

export type AgeBucket = (typeof AGE_BUCKETS)[number];

export const AGE_LABELS: Record<AgeBucket, string> = {
  '0-2': 'Under 2 years',
  '2-5': '2–5 years',
  '5-10': '5–10 years',
  '10-20': '10–20 years',
  '20+': '20+ years',
};

/** Ages above this are treated as data-entry errors (the raw data contains a few 300+ year "toasters"). */
export const MAX_PLAUSIBLE_AGE = 150;

export function ageBucket(age: number | null | undefined): AgeBucket | null {
  if (age == null || !Number.isFinite(age) || age < 0 || age > MAX_PLAUSIBLE_AGE) return null;
  if (age < 2) return '0-2';
  if (age < 5) return '2-5';
  if (age < 10) return '5-10';
  if (age < 20) return '10-20';
  return '20+';
}

/** Parses the ORDS `product_age` column (blank, integer or decimal). */
export function parseAge(raw: string | undefined): number | null {
  if (raw == null) return null;
  const s = raw.trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function isAgeBucket(value: unknown): value is AgeBucket {
  return typeof value === 'string' && (AGE_BUCKETS as readonly string[]).includes(value);
}
