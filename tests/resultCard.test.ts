import { describe, expect, it } from 'vitest';
import { basisText } from '../src/components/ResultCard.tsx';
import { itemBySlug } from '../src/data/index.ts';

const kettle = itemBySlug('kettle');
if (!kettle) throw new Error('kettle missing from the bundled model');

describe('basisText', () => {
  it('names the evidence behind a category-level estimate', () => {
    expect(
      basisText(kettle, null, null, { probs: [0.45, 0.12, 0.43], exactMatches: 8592, categoryTotal: 8592, basis: 'category' }),
    ).toBe('Based on 8,592 repair attempts on kettles.');
  });

  it('describes symptom and age together', () => {
    const text = basisText(kettle, 'heating', '2-5', {
      probs: [0.2, 0.15, 0.65],
      exactMatches: 218,
      categoryTotal: 8592,
      basis: 'category+symptom+age',
    });
    expect(text).toBe('Based on 218 repair attempts on kettles described as “heating problem”, aged 2–5 years.');
  });

  it('flags small samples', () => {
    const text = basisText(kettle, null, '0-2', { probs: [0.5, 0.1, 0.4], exactMatches: 40, categoryTotal: 8592, basis: 'category+age' });
    expect(text).toMatch(/small sample/);
  });

  it('never claims to be “based on 0” repairs', () => {
    const text = basisText(kettle, 'heating', '20+', {
      probs: [0.3, 0.1, 0.6],
      exactMatches: 0,
      categoryTotal: 8592,
      basis: 'category+symptom+age',
    });
    expect(text).toBe(
      'No recorded repair matches every detail, so this estimate starts from all 8,592 repairs of kettles and adjusts for the symptom and the age.',
    );
  });
});
