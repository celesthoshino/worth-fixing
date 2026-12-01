import { describe, expect, it } from 'vitest';
import { faultText, symptomForHit } from '../src/components/ItemSearch.tsx';
import { SEARCH_INDEX } from '../src/data/index.ts';
import { search } from '../src/lib/search.ts';

const firstHitSymptom = (query: string): string | null => {
  const hit = search(SEARCH_INDEX, query)[0];
  return hit ? symptomForHit(query, hit) : null;
};

describe('faultText', () => {
  it('removes the matched item name from the query', () => {
    expect(faultText('phone screen cracked', 'phone')).toBe('screen cracked');
    expect(faultText('Heater', 'heater')).toBe('');
    expect(faultText("my kettle won't heat up", 'Kettle')).toBe('my won t heat up');
  });
});

describe('symptoms picked up from the search box', () => {
  it.each(['phone charger', 'charger', 'heater', 'screen', 'speaker', 'steam iron', 'extension lead', 'power bank'])(
    'an item name on its own (“%s”) pre-selects no symptom',
    (query) => {
      expect(firstHitSymptom(query)).toBeNull();
    },
  );

  it.each([
    ["my kettle won't heat up", 'heating'],
    ["laptop won't charge", 'battery'],
    ['phone screen cracked', 'screen'],
    ["toaster won't turn on", 'no_power'],
  ])('“%s” → %s', (query, symptom) => {
    expect(firstHitSymptom(query)).toBe(symptom);
  });
});
