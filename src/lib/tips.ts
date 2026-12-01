/**
 * Safe first checks a non-expert can do before seeking a repair. Deliberately conservative:
 * nothing here involves opening mains-powered appliances.
 */
import type { SymptomId } from './symptoms.ts';

export const SAFETY_RULES: readonly string[] = [
  'Unplug it (and take out any batteries) before you inspect or clean anything.',
  'Never open microwaves, old CRT TVs or anything with large capacitors — they can hold a dangerous charge even when unplugged.',
  'A swollen, hot or leaking battery is a fire risk: stop charging it and take it to a battery drop-off, not the bin.',
  'If you can see bare wire, or it smells of burning, stop using it until it has been checked.',
];

export const GENERAL_TIPS: readonly string[] = [
  'Check the obvious first: a different socket, fresh batteries, the right charger, the on/off switch at the wall.',
  'Search the exact model number online — many common faults have well-known, cheap fixes.',
  'Not sure? Community repair events will diagnose it with you for free, so you can decide with real information.',
];

export const SYMPTOM_TIPS: Record<SymptomId, readonly string[]> = {
  no_power: [
    'Try the socket with something you know works, and check any switch on the wall or extension lead.',
    'If your plug has a fuse (UK and Ireland), a blown fuse is a common culprit — replace it with one of the same rating.',
    'Battery-powered? Charge it fully or fit fresh batteries, and clean any corrosion off the contacts.',
    'Heaters, fryers and some blenders have a thermal cut-out: unplug, let it cool for 30 minutes and try again.',
  ],
  intermittent: [
    'Look closely where the cable meets the plug and the appliance — kinks and flattened spots often hide broken wires.',
    'For lamps, try a new bulb and check the bulb holder; for battery items, clean and gently re-tension the contacts.',
    'Note when it cuts out (when moved? when warm?). That clue saves a repairer a lot of time.',
  ],
  cable_plug: [
    'Stop using it if any inner wires or copper are visible.',
    'Damaged cables can usually be shortened or replaced — in the repair data, cable and plug faults are among the most fixable of all.',
    'For chargers, try a different cable first to work out which part actually failed.',
  ],
  switch_button: [
    'With it unplugged, clean around sticky buttons with a little isopropyl alcohol on a cotton bud.',
    'Switches are often standard parts that a repairer can swap for a few pounds, euros or dollars.',
  ],
  battery: [
    'Try a different charger and cable, and gently clear lint from the charging port with a wooden toothpick (never metal).',
    'Replaceable batteries are often a cheap fix — look up your model on iFixit for the part and a guide.',
    'If the battery is swollen or gets hot, stop charging it and take it for safe recycling.',
  ],
  heating: [
    'Unplug and let it cool — many appliances have a thermal cut-out that resets.',
    'Limescale stops kettles, coffee machines and irons heating properly: descale following the manual.',
    'Heating elements and thermal fuses are replaceable, but they sit next to mains wiring — leave the inside to a repairer.',
  ],
  motor: [
    'Unplugged, check for blockages: hair wound round brush bars, full bags or filters, jammed blades.',
    'Vacuums: clean or replace the filters and check the drive belt — both are cheap parts.',
    'If it sparks or smells of burning, stop using it.',
  ],
  noise: [
    'Unplugged, look for something caught in fans, brushes or blades.',
    'Loose screws and panels rattle — tighten what you can reach from the outside.',
  ],
  water: [
    'Descale regularly — limescale is behind many coffee machine, kettle and iron problems.',
    'Check the water tank is seated properly and inspect seals; a worn seal is a cheap part.',
    'Never use a mains appliance that is leaking — water and electricity do not mix.',
  ],
  screen: [
    'For TVs and monitors, check the brightness, input source and cables before assuming the screen is dead.',
    'Cracked phone and tablet screens are replaced every day: compare part plus repair cost with a new device.',
  ],
  audio: [
    'Swap headphones, speakers or the source to work out which part is faulty.',
    'Crackly volume knobs often just need cleaning with electrical contact cleaner.',
    'Radios: extend the aerial and try another spot in the room before assuming a fault.',
  ],
  media: [
    'Clean the disc, and try a lens-cleaning disc for CD and DVD players.',
    'Cassette decks often just need a new rubber drive belt — a cheap and common repair.',
  ],
  software: [
    'Back up your photos and files first.',
    'Restart, install updates and free up storage; a factory reset (after a backup) fixes a lot.',
    'Slow computers often get years more life from an SSD or a lightweight operating system — repair cafés do this all the time.',
  ],
  physical: [
    'Many broken plastic parts can be glued with epoxy, or replaced with a spare or 3D-printed part.',
    'Don’t use a mains appliance with a cracked case that exposes the inside.',
  ],
};

/** Non-electric items have no symptom picker, so their tips are per category. */
const UNPOWERED_GENERAL: readonly string[] = [
  'Keep all the pieces, and note how it broke — it helps whoever repairs it.',
  'Search for the item and the problem online — spare parts exist for more things than you might think.',
  'Community repair events fix all sorts of non-electric items, from toys to tools.',
];

const UNPOWERED_TIPS: Readonly<Record<string, readonly string[]>> = {
  'clothing-textiles': [
    'Most clothing repairs are quick: re-sewing a seam, patching a hole, replacing a zip pull or a button.',
    'Keep the spare buttons and thread that came with the garment — matching parts make repairs invisible.',
    'A stuck zip often frees up with a little graphite pencil or soap rubbed along the teeth.',
    'Many repair cafés have sewing machines and volunteers who will show you how.',
  ],
  'household-non-electric': [
    'Blunt knives, scissors and garden tools can usually be sharpened — a classic repair café job.',
    'Loose handles and hinges often just need tightening or a new screw.',
    'Umbrellas, bags and suitcases: wheels, handles, zips and catches are often replaceable.',
  ],
  bicycle: [
    'Flat tyre? Pump it up and check for a puncture — patching an inner tube is cheap and quick to learn.',
    'A squeaky or slipping chain usually just needs cleaning and lubricating.',
    'Gears and brakes often only need adjusting — but brakes are safety-critical, so get them checked if unsure.',
  ],
  jewellery: [
    'Broken chains, clasps and jump rings are usually quick fixes with small pliers.',
    'Keep every piece, including loose stones and beads, in a small bag until it is repaired.',
  ],
  furniture: [
    'Wobbly chairs and tables usually need a joint re-glued or a screw tightened.',
    'Keep any broken pieces — they make a strong repair much easier.',
    'Scratches and worn finishes can often be revived rather than replaced.',
  ],
};

export const UNPOWERED_SAFETY_RULES: readonly string[] = [
  'Take care with blades and sharp tools — cut away from yourself and keep fingers clear.',
  'Bike brakes, steering and wheels are safety-critical: if in doubt, have them checked before you ride.',
  'Use glues and solvents in a ventilated space and follow the label.',
];

interface TipContext {
  slug: string;
  kind: 'eee' | 'unpowered';
}

export function tipsFor(symptom: SymptomId | null, category?: TipContext): readonly string[] {
  if (category?.kind === 'unpowered') return UNPOWERED_TIPS[category.slug] ?? UNPOWERED_GENERAL;
  return symptom ? SYMPTOM_TIPS[symptom] : GENERAL_TIPS;
}

export function safetyRulesFor(category?: TipContext): readonly string[] {
  return category?.kind === 'unpowered' ? UNPOWERED_SAFETY_RULES : SAFETY_RULES;
}
