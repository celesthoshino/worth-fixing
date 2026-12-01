import { describe, expect, it } from 'vitest';
import { SEARCH_INDEX } from '../src/data/index.ts';
import { editDistance, normalizeQuery, search } from '../src/lib/search.ts';

const top = (query: string): string | undefined => search(SEARCH_INDEX, query)[0]?.slug;

describe('search', () => {
  it.each([
    ['vacuum cleaner', 'vacuum'],
    ['hoover', 'vacuum'],
    ['staubsauger', 'vacuum'], // German, mined from real repair logs
    ['waterkoker', 'kettle'], // Dutch
    ['grille-pain', 'toaster'], // French
    ['kettel', 'kettle'], // typo
    ['iphone', 'mobile'],
    ['jeans', 'clothing-textiles'],
    ['secateurs', 'household-non-electric'],
    ['microwave', 'large-home-electrical'],
  ])('“%s” finds %s', (query, slug) => {
    expect(top(query)).toBe(slug);
  });

  it('understands whole sentences', () => {
    const hits = search(SEARCH_INDEX, "my kettle won't heat up");
    expect(hits[0]?.slug).toBe('kettle');
    // Weak single-word side-matches ("heat" → heater) are filtered out in sentence mode.
    expect(hits.map((h) => h.slug)).not.toContain('fan');
  });

  it.each([
    ["my tv won't turn on", 'flat-screen'], // not "turntable"
    ['tv not working', 'flat-screen'], // not "notebook"
    ['tv no picture', 'flat-screen'], // not "picture frame"
    ['pc not working', 'desktop-computer'],
    ['my pc is slow', 'desktop-computer'], // not "slow cooker"
    ["pc won't boot", 'desktop-computer'],
    ['phone screen cracked', 'mobile'], // the item word beats the part word "screen"
    ['ipad screen cracked', 'tablet'],
    ['phone speaker not working', 'mobile'],
    ['my hoover makes a grinding noise', 'vacuum'],
    ["laptop won't charge", 'laptop'],
    ['tv remote not working', 'tv-and-gaming-accessories'],
  ])('sentence “%s” → %s', (query, slug) => {
    expect(top(query)).toBe(slug);
  });

  it('returns nothing for very short or unknown queries', () => {
    expect(search(SEARCH_INDEX, 'a')).toEqual([]);
    expect(search(SEARCH_INDEX, 'zzzzqqqq')).toEqual([]);
  });

  it('respects the result limit', () => {
    expect(search(SEARCH_INDEX, 'e', 3).length).toBeLessThanOrEqual(3);
    expect(search(SEARCH_INDEX, 'player', 3).length).toBeLessThanOrEqual(3);
  });
});

describe('helpers', () => {
  it('normalizes punctuation and accents', () => {
    expect(normalizeQuery('Sèche-cheveux!')).toBe('seche cheveux');
  });

  it('computes bounded edit distance, counting a swap as one edit', () => {
    expect(editDistance('kettle', 'kettel')).toBe(1);
    expect(editDistance('lamp', 'lamp')).toBe(0);
    expect(editDistance('toaster', 'toastr')).toBe(1);
    expect(editDistance('kitten', 'sitting', 5)).toBe(3);
    expect(editDistance('kitten', 'sitting')).toBe(3); // over the default max of 2 → reported as max + 1
    expect(editDistance('abc', 'abcdefgh', 2)).toBe(3);
  });
});
