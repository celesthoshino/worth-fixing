import { describe, expect, it } from 'vitest';
import { detectSymptoms, normalizeText, symptomApplies, termToRegexSource } from '../src/lib/symptoms.ts';

describe('normalizeText', () => {
  it('lowercases, strips accents and turns apostrophes into spaces', () => {
    expect(normalizeText("  L'Écran NE S’ALLUME   pas ")).toBe('l ecran ne s allume pas');
    expect(normalizeText('Lädt nicht')).toBe('ladt nicht');
  });

  it('keeps Danish letters that have no decomposition', () => {
    expect(normalizeText('Ingen strøm, tænder ikke')).toBe('ingen strøm, tænder ikke');
  });
});

describe('termToRegexSource', () => {
  it('supports prefixes, phrases and raw regex', () => {
    expect(new RegExp(termToRegexSource('charg*'), 'u').test('charging')).toBe(true);
    expect(new RegExp(`^${termToRegexSource('no power')}$`, 'u').test('no   power')).toBe(true);
    expect(termToRegexSource('re:abc(?!d)')).toBe('abc(?!d)');
  });
});

describe('detectSymptoms', () => {
  it.each([
    ["Won't turn on at all", 'no_power'],
    ['Geht nicht mehr an', 'no_power'],
    ["Ne s'allume plus", 'no_power'],
    ['tænder ikke', 'no_power'],
    ['Laadt niet op', 'battery'],
    ['Akku lädt nicht', 'battery'],
    ['Kabel defekt, Stecker lose', 'cable_plug'],
    ['Frayed cord near the plug', 'cable_plug'],
    ['Wordt niet warm', 'heating'],
    ['Ne chauffe plus', 'heating'],
    ['Makes a grinding noise', 'noise'],
    ['Leaking water from the base', 'water'],
    ['Écran noir', 'screen'],
    ['No sound from left speaker', 'audio'],
    ['CD skips and will not eject', 'media'],
    ['Very slow, Windows needs reinstalling', 'software'],
    ['Wackelkontakt', 'intermittent'],
    ['Handle snapped off', 'physical'],
    ['Motor runs but brush roller does not spin', 'motor'],
  ])('%s → %s', (text, expected) => {
    expect(detectSymptoms(text)).toContain(expected);
  });

  it('returns nothing for empty or symptom-free notes', () => {
    expect(detectSymptoms('')).toEqual([]);
    expect(detectSymptoms(null)).toEqual([]);
    expect(detectSymptoms('Brought in by a lovely customer')).toEqual([]);
  });

  it('does not mistake "switch on" for a broken switch', () => {
    const found = detectSymptoms("Won't switch on");
    expect(found).toContain('no_power');
    expect(found).not.toContain('switch_button');
    expect(detectSymptoms('On/off switch broken')).toContain('switch_button');
  });

  it('does not treat "cordless" as a cable fault, in any language', () => {
    expect(detectSymptoms('Cordless vacuum')).not.toContain('cable_plug');
    expect(detectSymptoms('draadloze stofzuiger')).not.toContain('cable_plug');
    expect(detectSymptoms('kabelloser Staubsauger')).not.toContain('cable_plug');
    expect(detectSymptoms('ledningsfri støvsuger')).not.toContain('cable_plug');
    expect(detectSymptoms('draad los bij de stekker')).toContain('cable_plug');
  });

  it('does not read "accurate" as a battery (Dutch "accu")', () => {
    expect(detectSymptoms('Not accurate any more')).not.toContain('battery');
    expect(detectSymptoms('accu leeg')).toContain('battery');
  });

  it('reads "draad" and "fil" as thread, not wire, on sewing machines', () => {
    expect(detectSymptoms('de draad breekt steeds', 'Sewing machine')).not.toContain('cable_plug');
    expect(detectSymptoms('le fil casse', 'Sewing machine')).not.toContain('cable_plug');
    expect(detectSymptoms('Kabel defekt', 'Sewing machine')).toContain('cable_plug');
    expect(detectSymptoms('de draad breekt steeds', 'Lamp')).toContain('cable_plug');
  });

  it('matches at the very start and end of a note', () => {
    expect(detectSymptoms('Screen')).toEqual(['screen']);
    expect(detectSymptoms('no power')).toContain('no_power');
  });

  it('lists component-level symptoms before generic ones', () => {
    const found = detectSymptoms("Battery dead and it won't turn on");
    expect(found.indexOf('battery')).toBeLessThan(found.indexOf('no_power'));
  });
});

describe('symptomApplies', () => {
  it('scopes ambiguous symptoms to the right devices', () => {
    expect(symptomApplies('software', 'Laptop')).toBe(true);
    expect(symptomApplies('software', 'Watch/clock')).toBe(false);
    expect(symptomApplies('media', 'Power tool')).toBe(false);
    expect(symptomApplies('heating', 'Kettle')).toBe(true);
  });

  it('never applies to non-electric items', () => {
    expect(symptomApplies('physical', 'Unpowered - Furniture')).toBe(false);
  });
});
