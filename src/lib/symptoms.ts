/**
 * Multilingual symptom detection for repair notes.
 *
 * The Open Repair Data `problem` column is free text written by volunteers at repair events in
 * English, Dutch, German, French, Danish and more. We map it onto a small set of symptoms a member
 * of the public can recognise, using curated keyword lists (no ML, no API) so the exact same code
 * runs in the data pipeline and in the browser.
 *
 * Pattern mini-language (all terms are lowercase and accent-free, matching `normalizeText`):
 *   - `word`      whole-word match
 *   - `stem*`     word starting with `stem`
 *   - `a b c`     phrase; words separated by any whitespace, hyphen or slash
 *   - `re:<src>`  raw regular-expression source, for the rare case that needs a lookahead
 */

export const SYMPTOM_IDS = [
  'screen',
  'battery',
  'water',
  'heating',
  'media',
  'audio',
  'software',
  'motor',
  'noise',
  'cable_plug',
  'switch_button',
  'intermittent',
  'physical',
  'no_power',
] as const;

export type SymptomId = (typeof SYMPTOM_IDS)[number];

export interface SymptomInfo {
  id: SymptomId;
  label: string;
  hint: string;
}

/** Display metadata, in the order symptoms are offered to users. */
export const SYMPTOMS: Record<SymptomId, SymptomInfo> = {
  no_power: { id: 'no_power', label: "Won't turn on", hint: 'Completely dead — no lights, no sound' },
  intermittent: { id: 'intermittent', label: 'Works on and off', hint: 'Cuts out, flickers, loose connection' },
  cable_plug: { id: 'cable_plug', label: 'Cable, plug or wire', hint: 'Frayed cord, loose plug, broken wire' },
  switch_button: { id: 'switch_button', label: 'Switch or button', hint: 'Stiff, broken or unresponsive controls' },
  battery: { id: 'battery', label: 'Battery or charging', hint: "Won't charge or drains fast" },
  heating: { id: 'heating', label: 'Heating problem', hint: 'Stays cold, or overheats' },
  motor: { id: 'motor', label: 'Motor or moving parts', hint: "Doesn't spin, jammed, weak suction" },
  noise: { id: 'noise', label: 'Strange noise', hint: 'Grinding, rattling, buzzing, vibrating' },
  water: { id: 'water', label: 'Leak, water or limescale', hint: 'Drips, no water flow, steam issues' },
  screen: { id: 'screen', label: 'Screen or display', hint: 'Cracked, blank, lines, no picture' },
  audio: { id: 'audio', label: 'Sound or reception', hint: 'No sound, crackles, one side, no stations' },
  media: { id: 'media', label: "Disc or tape won't play", hint: 'CD, DVD, cassette, record, laser' },
  software: { id: 'software', label: 'Slow, software or data', hint: "Won't boot, updates, passwords, storage" },
  physical: { id: 'physical', label: 'Cracked or broken part', hint: 'Snapped, dropped, broken lid or handle' },
};

// Terms that are shared with per-category exclusions below.
const DRAAD = 're:draad(?!lo)\\p{L}*'; // Dutch wire (or thread) — but not "draadloos", wireless
const FIL = 'fil'; // French wire (or thread)
const FILS = 'fils';

const TERMS: Record<SymptomId, readonly string[]> = {
  screen: [
    'screen*', 'display*', 'lcd', 'backlight*', 'no picture', 'picture', 'image', 'pixel*', 'lines on',
    'scherm*', 'beeld*', 'bildschirm*', 'bild', 'ecran*', 'affichage', 'afficheur*', 'skærm*', 'billede*',
  ],
  battery: [
    'batter*', 'charg*', 'power bank', 'powerbank',
    'batterij*', 'accu', 'accus', 'laadt niet', 'laad niet', 'oplad*', 'lader',
    'akku*', 'ladt nicht', 'ladt nichts', 'ladegerat*', 'ladekabel*',
    'pile', 'piles',
    'lader ikke',
  ],
  water: [
    'leak*', 'water', 'pump', 'pumps', 'descal*', 'limescale', 'steam*', 'drip*',
    'lekt', 'lekken', 'lekkage*', 'lek', 'pomp*', 'kalk*', 'ontkalk*', 'stoom*', 'druppel*',
    'undicht*', 'leckt', 'leck', 'wasser', 'pumpe*', 'entkalk*', 'verkalkt', 'dampf*', 'tropft',
    'fuite*', 'fuit', 'eau', 'pompe*', 'detartr*', 'calcaire', 'vapeur*', 'coule', 'goutte*',
    'lækker', 'læk*', 'vand', 'damp', 'drypper',
  ],
  heating: [
    'heat', 'heats', 'heating', 'heater', 'heaters', 'overheat*', 'element', 'elements', 'thermostat*',
    'warm', 'warms', 'warming', 'cold', 'not hot', 'temperature',
    'verwarm*', 'element*', 'thermostaat*', 'heet', 'koud', 'oververhit*', 'temperatuur',
    'heiz*', 'kalt', 'uberhitz*', 'temperatur',
    'chauff*', 'resistance*', 'froid', 'surchauff*',
    'varm*', 'termostat*', 'kold', 'overophed*',
  ],
  media: [
    'cd', 'cds', 'disc', 'discs', 'dvd', 'dvds', 'cassette*', 'tape deck', 'tape player', 'laser*',
    'turntable*', 'stylus', 'needle', 'skipping', 'skips', "won t read", "doesn t read", 'not reading',
    'eject*', 'cd tray', 'disc tray', 'vinyl', 'vhs', 'video tape',
    'leest niet', 'naald',
    'kassette*', 'liest nicht', 'schublade', 'nadel', 'plattenteller',
    'lit pas', 'lit plus', 'tiroir',
    'læser ikke', 'skuffe',
  ],
  audio: [
    'no sound', 'no audio', 'sound quality', 'sound cuts', 'poor sound', 'bad sound', 'low sound',
    'audio', 'speaker', 'speakers', 'volume', 'distort*', 'crackl*', 'hiss*', 'headphone jack', 'jack',
    'one side', 'channel', 'channels', 'reception', 'tuning', 'tuner', 'station', 'stations', 'signal', 'mono',
    'geen geluid', 'slecht geluid', 'geluid valt weg', 'kraak*', 'luidspreker*', 'ontvangst', 'zender*',
    'kein ton', 'ton', 'lautsprecher*', 'lautstarke', 'rauscht', 'rauschen', 'knackt', 'knistert', 'empfang', 'sender',
    'pas de son', 'plus de son', 'le son', 'du son', 'son faible', 'haut parleur*', 'gresill*',
    'ingen lyd', 'lyden', 'højttaler*', 'modtagelse',
  ],
  software: [
    'software', 'slow*', 'windows', 'linux', 'operating system', 'update*', 'upgrad*', 'virus*', 'malware',
    'password*', 'boot*', "won t load", 'freez*', 'crash*', 'app', 'apps', 'account', 'login', 'log in', 'data',
    'storage', 'memory', 'hard drive', 'hard disk', 'ssd', 'hdd', 'settings', 'set up', 'setup', 'factory reset',
    'wifi', 'wi fi', 'bluetooth', 'internet', 'sync*',
    'traag', 'langzaam', 'opstarten', 'start niet op', 'wachtwoord*', 'instellen', 'instelling*', 'harde schijf', 'geheugen',
    'langsam', 'fahrt nicht hoch', 'passwort*', 'einrichten', 'festplatte*', 'speicher*', 'absturz*', 'sturzt ab', 'aktualisier*',
    'lent', 'lente', 'logiciel*', 'mot de passe', 'mise a jour', 'demarrage', 'disque dur', 'memoire', 'parametr*',
    'langsom*', 'adgangskode*', 'opdater*', 'harddisk', 'starter ikke op', 'indstilling*',
  ],
  motor: [
    'motor*', 'belt', 'belts', 'gear', 'gears', 'gearbox', 'bearing*', 'brushes', 'carbon brush*', 'spindle*',
    'jam', 'jams', 'jammed', 'stuck', 'seized', 'blocked', 'blockage', 'clog*', "won t spin", "doesn t spin",
    'not spinning', "won t rotate", "doesn t rotate", 'not rotating', 'mechanism*', 'suction', 'roller', 'rollers',
    'riem*', 'snaar*', 'tandwiel*', 'koolborstel*', 'draait niet', 'loopt vast', 'zit vast', 'geblokkeerd',
    'zuigt niet', 'zuigkracht', 'verstopt', 'mechaniek', 'mechanisme',
    'riemen', 'keilriemen', 'zahnrad*', 'kohleburst*', 'lauft nicht', 'dreht nicht', 'dreht sich nicht',
    'blockiert', 'klemmt', 'saugt nicht', 'saugleistung', 'verstopft', 'mechanik',
    'moteur*', 'courroie*', 'engrenage*', 'charbon*', 'ne tourne', 'tourne plus', 'bloque', 'bloquee',
    'coince*', 'aspire plus', 'aspiration', 'mecanisme*',
    'drivrem*', 'kører ikke', 'sidder fast', 'suger ikke', 'tandhjul*',
  ],
  noise: [
    'nois*', 'grinding', 'rattl*', 'squeak*', 'squeal*', 'buzz*', 'humming', 'hums', 'clicking', 'clicks',
    'screech*', 'loud', 'vibrat*', 'whining',
    'lawaai*', 'herrie', 'maakt geluid', 'maakt veel geluid', 'raar geluid', 'vreemd geluid', 'piept', 'piepen',
    'rammel*', 'bromt', 'trilt', 'tikt',
    'gerausch*', 'laut', 'brummt', 'quietsch*', 'rattert', 'klappert', 'pfeift', 'vibriert', 'summt',
    'bruit*', 'grince*', 'vibre*', 'siffle*', 'claque*',
    'støj*', 'larm*', 'hyler', 'brummer', 'mærkelig lyd', 'underlig lyd',
  ],
  cable_plug: [
    'cable*', 'cord', 'cords', 'power cord', 'flex', 'lead', 'leads', 'wire', 'wires', 'wiring', 'plug', 'plugs',
    'socket', 'sockets',
    // "-loos"/"-los"/"-sfri" forms mean cordless or wireless, not a cable fault.
    're:snoer(?!lo)\\p{L}*', 're:kabel(?!lo)\\p{L}*', DRAAD, 'stekker*', 'aansluitsnoer*', 'stopcontact*',
    'stecker*', 'netzkabel*', 'leitung*', 'steckdose*',
    FIL, FILS, 'cordon*', 'prise', 'prises',
    're:ledning(?!sfri)\\p{L}*', 'stik', 'stikket', 'stikkontakt*',
  ],
  switch_button: [
    // "switch" but not "switch on/off" (that phrasing describes the symptom, not the part)
    're:switch(?:es)?(?![\\s\\-/]+(?:on|off)(?![\\p{L}\\p{N}]))',
    'button*', 'knob*', 'dial', 'dials', 'trigger', 'controls', 'control panel', 'keypad',
    'schakelaar*', 'knop*', 'drukknop*',
    'schalter*', 'taste', 'tasten', 'knopf*', 'drehknopf*',
    'interrupteur*', 'bouton*',
    'afbryder*',
  ],
  intermittent: [
    'intermittent*', 'on and off', 'cuts out', 'cutting out', 'cut out', 'comes and goes', 'sometimes',
    'occasionally', 'loose connection*', 'loose contact*', 'bad connection', 'poor connection', 'flicker*',
    'only works', 'works only', 'keeps turning off', 'turns off', 'switches off', 'shuts off', 'shuts down', 'goes off',
    'soms', 'af en toe', 'slecht contact', 'los contact', 'valt uit', 'valt weg', 'flikker*', 'knippert', 'hapert',
    'zo nu en dan', 'wisselend',
    'wackelkontakt*', 'manchmal', 'ab und zu', 'geht aus', 'schaltet ab', 'schaltet sich aus', 'flacker*',
    'setzt aus', 'zeitweise', 'sporadisch',
    'faux contact*', 'mauvais contact*', 'par intermittence', 'parfois', 'de temps en temps', 's eteint',
    'se coupe', 'clignot*',
    'løs forbindelse', 'nogle gange', 'af og til', 'slukker', 'blinker', 'flimrer',
  ],
  physical: [
    'crack', 'cracks', 'cracked', 'snapped', 'broken off', 'broke off', 'came off', 'come off', 'fell off',
    'dropped', 'hinge*', 'handle', 'handles', 'lid', 'housing', 'casing', 'shattered', 'smashed', 'bent',
    'damaged', 'torn', 'missing', 'split', 'chipped', 'melted',
    'gebroken', 'afgebroken', 'gebarsten', 'barst*', 'scharnier*', 'hengsel*', 'handvat*', 'deksel*',
    'behuizing*', 'gevallen', 'beschadigd', 'gesmolten', 'ontbreekt',
    'gebrochen', 'abgebrochen', 'gesprungen', 'gerissen', 'riss', 'risse', 'griff', 'deckel*', 'gehause*',
    'heruntergefallen', 'runtergefallen', 'beschadigt', 'geschmolzen', 'fehlt',
    'casse', 'cassee', 'casses', 'cassees', 'fissur*', 'fendu*', 'charniere*', 'poignee*', 'couvercle*',
    'boitier*', 'tombe', 'tombee', 'abime*', 'fondu', 'manque',
    'knækket', 'revnet', 'revne*', 'hængsel*', 'handtag*', 'tabt', 'smeltet', 'mangler',
  ],
  no_power: [
    "won t turn on", 'wont turn on', 'will not turn on', "doesn t turn on", 'doesnt turn on', 'does not turn on',
    'not turning on', "won t switch on", 'wont switch on', 'will not switch on', "doesn t switch on",
    'doesnt switch on', 'does not switch on', 'not switching on', "won t power on", 'wont power on',
    "won t start", 'wont start', 'will not start', "doesn t start", 'doesnt start', 'does not start',
    'not starting', "won t come on", 'wont come on', "doesn t come on", 'doesnt come on', 'not coming on',
    'no power', 'not powering', 'no life', 'dead', 'nothing happens',
    'gaat niet aan', 'gaat niet meer aan', 'geen stroom', 'geen spanning', 'start niet', 'doet niets', 'doet niks',
    'springt niet aan', 'slaat niet aan', 'geen reactie',
    'geht nicht an', 'geht nicht mehr an', 'lasst sich nicht einschalten', 'lasst sich nicht mehr einschalten',
    'schaltet nicht ein', 'kein strom', 'startet nicht', 'keine funktion', 'ohne funktion', 'keine reaktion',
    's allume plus', 'ne s allume pas', 'ne demarre pas', 'ne demarre plus', 'demarre plus', 'pas de courant',
    'plus de courant', 'aucune reaction',
    'tænder ikke', 'starter ikke', 'ingen strøm', 'ingen reaktion',
  ],
};

// A consumed start-of-word boundary instead of a lookbehind: lookbehind crashes Safari before 16.4,
// and these patterns are only ever used with .test(), so consuming one character is harmless.
const BOUNDARY_BEFORE = '(?:^|[^\\p{L}\\p{N}])';
const BOUNDARY_AFTER = '(?![\\p{L}\\p{N}])';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Compiles one term of the pattern mini-language into regex source (without boundaries). */
export function termToRegexSource(term: string): string {
  if (term.startsWith('re:')) return term.slice(3);
  const isPrefix = term.endsWith('*');
  const core = isPrefix ? term.slice(0, -1) : term;
  const body = core.split(' ').map(escapeRegExp).join('[\\s\\-/]+');
  return isPrefix ? `${body}\\p{L}*` : body;
}

function compile(terms: readonly string[]): RegExp {
  const alternatives = terms.map(termToRegexSource).join('|');
  return new RegExp(`${BOUNDARY_BEFORE}(?:${alternatives})${BOUNDARY_AFTER}`, 'u');
}

type PatternList = ReadonlyArray<readonly [SymptomId, RegExp]>;

const PATTERNS: PatternList = SYMPTOM_IDS.map((id) => [id, compile(TERMS[id])] as const);

/**
 * Words that mean something else for one kind of product: on sewing machines the Dutch "draad" and
 * French "fil" almost always mean thread, not a mains wire.
 */
const CATEGORY_EXCLUSIONS: Readonly<Record<string, Partial<Record<SymptomId, readonly string[]>>>> = {
  'Sewing machine': { cable_plug: [DRAAD, FIL, FILS] },
};

const patternCache = new Map<string, PatternList>();

function patternsFor(ordsCategory: string | undefined): PatternList {
  const exclusions = ordsCategory ? CATEGORY_EXCLUSIONS[ordsCategory] : undefined;
  if (!ordsCategory || !exclusions) return PATTERNS;
  let patterns = patternCache.get(ordsCategory);
  if (!patterns) {
    patterns = PATTERNS.map(([id, pattern]) => {
      const drop = exclusions[id];
      return drop ? ([id, compile(TERMS[id].filter((term) => !drop.includes(term)))] as const) : ([id, pattern] as const);
    });
    patternCache.set(ordsCategory, patterns);
  }
  return patterns;
}

/**
 * Lowercases, strips accents (é → e, ä → a, å → a; æ/ø/ß are kept), turns apostrophes into spaces
 * (so "won't" → "won t" and "l'eau" → "l eau") and collapses whitespace.
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[’‘`´']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns every symptom mentioned in a repair note, most specific first (component-level symptoms
 * such as "screen" or "battery" before generic ones such as "won't turn on"). Pass the ORDS product
 * category when known, so category-specific meanings (thread vs. wire) are respected.
 */
export function detectSymptoms(text: string | null | undefined, ordsCategory?: string): SymptomId[] {
  if (!text) return [];
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const found: SymptomId[] = [];
  for (const [id, pattern] of patternsFor(ordsCategory)) {
    if (pattern.test(normalized)) found.push(id);
  }
  return found;
}

export function isSymptomId(value: unknown): value is SymptomId {
  return typeof value === 'string' && (SYMPTOM_IDS as readonly string[]).includes(value);
}

/**
 * Some keywords are ambiguous outside a few device types ("slow" on a clock means it loses time;
 * a "disc" on a power tool is a sanding disc), so those symptoms only apply to these ORDS categories.
 * Symptoms not listed here apply to every powered category.
 */
const SYMPTOM_SCOPE: Partial<Record<SymptomId, ReadonlySet<string>>> = {
  software: new Set([
    'Laptop', 'Desktop computer', 'Tablet', 'Mobile', 'PC accessory', 'Printer/scanner', 'Games console',
    'Handheld entertainment device', 'Flat screen', 'TV and gaming-related accessories', 'Digital compact camera',
    'DSLR/video camera', 'Projector',
  ]),
  media: new Set([
    'Hi-Fi separates', 'Hi-Fi integrated', 'Portable radio', 'Handheld entertainment device',
    'TV and gaming-related accessories', 'Laptop', 'Desktop computer', 'Games console', 'PC accessory',
  ]),
};

/** Whether a symptom is meaningful for an ORDS product category. Unpowered items have no symptoms. */
export function symptomApplies(symptom: SymptomId, ordsCategory: string): boolean {
  if (ordsCategory.startsWith('Unpowered')) return false;
  const scope = SYMPTOM_SCOPE[symptom];
  return scope ? scope.has(ordsCategory) : true;
}
