/**
 * Mines real item names from the ORDS `partner_product_category` column for search, e.g.
 * "Household appliances electric ~ Electric kettle / Electric jug" → ["electric kettle", "electric jug"].
 */

/** Generic product labels that would only add noise to search. */
const TERM_STOPWORDS = new Set([
  'misc', 'miscellaneous', 'other', 'others', 'overig', 'overige', 'overigen', 'andet', 'andre', 'autre', 'autres',
  'sonstiges', 'sonstige', 'diverse', 'divers', 'diversen', 'various', 'mixed', 'unknown', 'unbekannt', 'onbekend',
  'inconnu', 'ukendt', 'electrical', 'electric', 'electronic', 'electronics', 'electrical item', 'electrical items',
  'elektro', 'elektronik', 'elektrisch', 'électrique', 'electrique', 'item', 'items', 'product', 'products',
  'appliance', 'appliances', 'apparaat', 'apparaten', 'appareil', 'gerät', 'geräte', 'ting', 'objet', 'object',
  'objects', 'thing', 'things', 'non-eee', 'eee', 'unpowered', 'powered', 'test', 'n/a', 'none', 'small', 'large',
  'household appliances electric', 'household appliances', 'display and sound equipment', 'computer equipment',
  'small home electrical', 'large home electrical', 'petit electro', 'petit électro', 'allgemein', 'general',
  'generic', 'broken', 'kaputt', 'defekt', 'defect', 'repair', 'reparatur', 'misc unpowered', 'unpowered misc',
]);

/** Catch-all categories whose item names would only add noise to search. */
const NO_TERM_CATEGORIES = new Set(['Misc', 'Unpowered - Other']);

export function extractTerms(raw: string, ords: string): string[] {
  if (NO_TERM_CATEGORIES.has(ords)) return [];
  // Drop parentheticals before splitting, so "charger (battery / power supply)" stays one item.
  const tail = (raw.split('~').pop() ?? '').replace(/\([^)]*\)?/g, ' ');
  const terms = new Set<string>();
  for (const piece of tail.split(/[/;,|+]+/)) {
    const term = piece
      .replace(/["“”`()[\]{}]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[-.:]+|[-.:]+$/g, '')
      .trim()
      .toLowerCase();
    if (term.length < 3 || term.length > 32) continue;
    if (!/\p{L}{3}/u.test(term) || /\d{3,}/.test(term)) continue;
    if (TERM_STOPWORDS.has(term) || term === ords.toLowerCase()) continue;
    terms.add(term);
  }
  return [...terms];
}
