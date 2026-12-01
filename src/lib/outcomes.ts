/**
 * Repair outcomes as recorded by the Open Repair Data Standard (ORDS).
 *
 *  - fixed:      repaired at the event
 *  - repairable: diagnosed as fixable, but needed a part, more time or a specialist
 *  - eol:        "end of life" — could not be repaired
 *
 * Rows with status "Unknown" are excluded from every rate in this project.
 */
export type Outcome = 'fixed' | 'repairable' | 'eol';

/** Counts or probabilities, always in the order [fixed, repairable, eol]. */
export type Triple = [number, number, number];

export const OUTCOMES: readonly Outcome[] = ['fixed', 'repairable', 'eol'];

export const OUTCOME_LABELS: Record<Outcome, string> = {
  fixed: 'Fixed on the spot',
  repairable: 'Fixable with a part or more time',
  eol: 'Beyond repair',
};

/** Maps an ORDS `repair_status` value to an index into a {@link Triple}, or null for Unknown/invalid. */
export function outcomeIndex(status: string): 0 | 1 | 2 | null {
  switch (status.trim()) {
    case 'Fixed':
      return 0;
    case 'Repairable':
      return 1;
    case 'End of life':
      return 2;
    default:
      return null;
  }
}

export const zero = (): Triple => [0, 0, 0];

export const total = (t: Triple): number => t[0] + t[1] + t[2];

export function addInto(target: Triple, source: Triple): Triple {
  target[0] += source[0];
  target[1] += source[1];
  target[2] += source[2];
  return target;
}

/** Turns counts into proportions. An all-zero triple yields a uniform distribution. */
export function normalize(t: Triple): Triple {
  const n = total(t);
  if (n <= 0) return [1 / 3, 1 / 3, 1 / 3];
  return [t[0] / n, t[1] / n, t[2] / n];
}

/** Barriers ORDS records when an item reaches end of life. */
export const BARRIERS = {
  parts_unavailable: 'Spare parts not available',
  parts_expensive: 'Spare parts too expensive',
  no_way_to_open: 'No way to open product',
  no_info: 'Repair information not available',
  no_equipment: 'Lack of equipment',
  worn_out: 'Product too worn out',
} as const;

export type BarrierId = keyof typeof BARRIERS;

export const BARRIER_IDS = Object.keys(BARRIERS) as BarrierId[];

const BARRIER_BY_LABEL = new Map<string, BarrierId>(
  BARRIER_IDS.map((id) => [BARRIERS[id].toLowerCase(), id]),
);

export function barrierId(label: string): BarrierId | null {
  return BARRIER_BY_LABEL.get(label.trim().toLowerCase()) ?? null;
}
