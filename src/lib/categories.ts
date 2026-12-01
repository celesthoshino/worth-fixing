/**
 * Friendly metadata for every Open Repair Data product category.
 *
 * Weights and embodied-carbon figures come from The Restart Project's Fixometer LCA reference data
 * (2021, CC BY-SA 4.0): https://github.com/TheRestartProject/environmental-impact-data
 * `preUseCo2eKg` is the average manufacturing + distribution footprint of a new product. Where the
 * Restart data has no exact category we use the closest one and say so in `lcaNote`.
 */
export type IconKey =
  | 'vacuum' | 'lamp' | 'drill' | 'coffee' | 'plug' | 'speaker' | 'blender' | 'cooking' | 'radio' | 'laptop'
  | 'sewing' | 'clock' | 'microwave' | 'toaster' | 'lights' | 'iron' | 'kettle' | 'toy' | 'beauty' | 'printer'
  | 'remote' | 'charger' | 'stereo' | 'phone' | 'tv' | 'tablet' | 'headphones' | 'dryer' | 'fan' | 'gamepad'
  | 'mouse' | 'shredder' | 'air' | 'desktop' | 'camera' | 'projector' | 'console' | 'music' | 'video' | 'misc'
  | 'shirt' | 'home' | 'bike' | 'gem' | 'sofa' | 'box';

export interface LcaFigures {
  /** Average product weight in kg. */
  weightKg: number;
  /** Average pre-use (manufacture + distribution) footprint in kg CO2e, or null if unavailable. */
  preUseCo2eKg: number | null;
  /** The Restart Project category the figures were taken from. */
  source: string;
}

export interface CategoryMeta {
  /** Exact `product_category` value in Open Repair Data. */
  ords: string;
  slug: string;
  label: string;
  /** Lowercase plural for sentences: "Based on 2,345 repairs of vacuum cleaners". */
  plural: string;
  examples: string;
  icon: IconKey;
  kind: 'eee' | 'unpowered';
  /** Extra English search words (the data pipeline also mines real item names from the dataset). */
  synonyms: readonly string[];
  lca: LcaFigures | null;
  lcaNote?: string;
}

/**
 * Restart Project methodology: a successful repair displaces 50% of a new product's manufacture,
 * so emissions avoided ≈ pre-use CO2e × 0.5.
 */
export const DISPLACEMENT_RATE = 0.5;

const lca = (weightKg: number, preUseCo2eKg: number | null, source: string): LcaFigures => ({
  weightKg,
  preUseCo2eKg,
  source,
});

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    ords: 'Vacuum', slug: 'vacuum', label: 'Vacuum cleaner', plural: 'vacuum cleaners', icon: 'vacuum', kind: 'eee',
    examples: 'Upright, cylinder, handheld and cordless vacuums',
    synonyms: ['vacuum cleaner', 'hoover', 'hover', 'dyson', 'henry', 'handheld vacuum', 'cordless vacuum', 'robot vacuum', 'dustbuster', 'carpet cleaner'],
    lca: lca(6.800588235, 36.01428571, 'Vacuum'),
  },
  {
    ords: 'Lamp', slug: 'lamp', label: 'Lamp', plural: 'lamps', icon: 'lamp', kind: 'eee',
    examples: 'Table, floor, desk and ceiling lamps',
    synonyms: ['table lamp', 'floor lamp', 'desk lamp', 'standard lamp', 'reading lamp', 'light fitting', 'lampshade', 'bedside lamp', 'ceiling light', 'chandelier'],
    lca: lca(2.6806, 14.964, 'Lamp'),
  },
  {
    ords: 'Power tool', slug: 'power-tool', label: 'Power tool', plural: 'power tools', icon: 'drill', kind: 'eee',
    examples: 'Drills, sanders, saws, hedge trimmers, strimmers',
    synonyms: ['drill', 'cordless drill', 'sander', 'jigsaw', 'circular saw', 'angle grinder', 'grinder', 'hedge trimmer', 'strimmer', 'leaf blower', 'glue gun', 'soldering iron', 'screwdriver', 'chainsaw', 'pressure washer', 'multitool'],
    lca: lca(1.65, 26.65, 'Power tool'),
  },
  {
    ords: 'Coffee maker', slug: 'coffee-maker', label: 'Coffee maker', plural: 'coffee makers', icon: 'coffee', kind: 'eee',
    examples: 'Espresso machines, pod machines, filter coffee makers, grinders',
    synonyms: ['coffee machine', 'espresso machine', 'nespresso', 'senseo', 'dolce gusto', 'tassimo', 'filter coffee', 'cafetiere', 'coffee grinder', 'bean to cup', 'percolator'],
    lca: lca(1.28, 17.5, 'Coffee Maker'),
  },
  {
    ords: 'Small home electrical', slug: 'small-home-electrical', label: 'Small household appliance', plural: 'small household appliances', icon: 'plug', kind: 'eee',
    examples: 'Heaters, scales, electric blankets, landline phones, massagers',
    synonyms: ['heater', 'fan heater', 'electric blanket', 'scales', 'bathroom scales', 'landline', 'cordless phone', 'telephone', 'laminator', 'massager', 'baby monitor', 'calculator', 'garment steamer', 'blood pressure monitor', 'multimeter'],
    lca: lca(1.53, 42.80333333, 'Small home electrical'),
  },
  {
    ords: 'Hi-Fi separates', slug: 'hi-fi-separates', label: 'Hi-fi component', plural: 'hi-fi components', icon: 'speaker', kind: 'eee',
    examples: 'Speakers, amplifiers, CD players, turntables, tape decks',
    synonyms: ['speaker', 'speakers', 'amplifier', 'amp', 'cd player', 'turntable', 'record player', 'tape deck', 'cassette deck', 'receiver', 'tuner', 'dvd player', 'subwoofer'],
    lca: lca(8.72, 123.86, 'Hi-Fi separates'),
  },
  {
    ords: 'Food processor', slug: 'food-processor', label: 'Food processor or blender', plural: 'food processors and blenders', icon: 'blender', kind: 'eee',
    examples: 'Food processors, blenders, stand and hand mixers, juicers',
    synonyms: ['blender', 'mixer', 'hand mixer', 'stand mixer', 'kitchenaid', 'kenwood chef', 'hand blender', 'stick blender', 'juicer', 'smoothie maker', 'mincer', 'chopper', 'nutribullet', 'thermomix'],
    lca: lca(3.068333333, 49.8, 'Blender'),
    lcaNote: 'Restart Project average for blenders.',
  },
  {
    ords: 'Small kitchen item', slug: 'small-kitchen-item', label: 'Small kitchen appliance', plural: 'small kitchen appliances', icon: 'cooking', kind: 'eee',
    examples: 'Air fryers, bread makers, rice cookers, sandwich makers, milk frothers',
    synonyms: ['air fryer', 'bread maker', 'breadmaker', 'rice cooker', 'slow cooker', 'sandwich maker', 'toastie maker', 'waffle maker', 'milk frother', 'deep fat fryer', 'soup maker', 'kitchen scales', 'grill', 'health grill', 'pressure cooker', 'electric hob', 'egg boiler', 'yogurt maker'],
    lca: lca(2.9525, 30.9, 'Small kitchen item'),
  },
  {
    ords: 'Portable radio', slug: 'portable-radio', label: 'Radio', plural: 'radios', icon: 'radio', kind: 'eee',
    examples: 'Portable, DAB, clock and transistor radios',
    synonyms: ['radio', 'dab radio', 'transistor radio', 'clock radio', 'radio alarm', 'roberts radio', 'wind up radio', 'radio cassette'],
    lca: lca(2.055, 54.65, 'Portable radio'),
  },
  {
    ords: 'Laptop', slug: 'laptop', label: 'Laptop', plural: 'laptops', icon: 'laptop', kind: 'eee',
    examples: 'Laptops, notebooks, netbooks, Chromebooks, MacBooks',
    synonyms: ['notebook', 'netbook', 'chromebook', 'macbook', 'thinkpad', 'notebook computer', 'portable computer'],
    lca: lca(1.834364055, 265.3158889, 'Laptop medium'),
    lcaNote: 'Restart Project average for medium-sized laptops.',
  },
  {
    ords: 'Sewing machine', slug: 'sewing-machine', label: 'Sewing machine', plural: 'sewing machines', icon: 'sewing', kind: 'eee',
    examples: 'Sewing machines and overlockers',
    synonyms: ['overlocker', 'serger', 'singer', 'embroidery machine'],
    lca: lca(8.6, 35, 'Sewing machine'),
  },
  {
    ords: 'Watch/clock', slug: 'watch-clock', label: 'Watch or clock', plural: 'watches and clocks', icon: 'clock', kind: 'eee',
    examples: 'Wristwatches, alarm clocks, wall and mantel clocks',
    synonyms: ['watch', 'clock', 'wristwatch', 'alarm clock', 'wall clock', 'mantel clock', 'cuckoo clock', 'smartwatch', 'timer', 'kitchen timer'],
    lca: lca(1.3, 28.29071429, 'Watch/clock'),
  },
  {
    ords: 'Large home electrical', slug: 'large-home-electrical', label: 'Large appliance', plural: 'large appliances', icon: 'microwave', kind: 'eee',
    examples: 'Microwaves, lawnmowers, ovens, radiators, e-bikes, fridges',
    synonyms: ['microwave', 'microwave oven', 'lawnmower', 'lawn mower', 'oven', 'electric heater', 'radiator', 'oil radiator', 'fridge', 'freezer', 'tumble dryer', 'washing machine', 'dishwasher', 'induction hob', 'e-bike', 'ebike', 'electric scooter', 'mini oven', 'toaster oven'],
    lca: lca(5.84, 35.34, 'Large home electrical'),
  },
  {
    ords: 'Toaster', slug: 'toaster', label: 'Toaster', plural: 'toasters', icon: 'toaster', kind: 'eee',
    examples: 'Pop-up toasters',
    synonyms: ['pop up toaster', 'two slice toaster', 'four slice toaster'],
    lca: lca(1.465, 8.125666667, 'Toaster'),
  },
  {
    ords: 'Decorative or safety lights', slug: 'decorative-or-safety-lights', label: 'Fairy lights & torches', plural: 'fairy lights and torches', icon: 'lights', kind: 'eee',
    examples: 'Christmas lights, torches, night lights, bike lights, solar lights',
    synonyms: ['fairy lights', 'christmas lights', 'string lights', 'torch', 'flashlight', 'night light', 'bike light', 'solar light', 'head torch', 'light chain', 'lava lamp'],
    lca: lca(0.4575, 14.715, 'Decorative or safety lights'),
  },
  {
    ords: 'Iron', slug: 'iron', label: 'Iron', plural: 'irons', icon: 'iron', kind: 'eee',
    examples: 'Steam irons and steam generators',
    synonyms: ['steam iron', 'clothes iron', 'steam generator', 'steam station'],
    lca: lca(1.17, 11, 'Iron'),
  },
  {
    ords: 'Kettle', slug: 'kettle', label: 'Kettle', plural: 'kettles', icon: 'kettle', kind: 'eee',
    examples: 'Electric kettles and water boilers',
    synonyms: ['electric kettle', 'jug kettle', 'water boiler', 'hot water dispenser', 'tea maker'],
    lca: lca(1.2454, 44.32, 'Kettle'),
  },
  {
    ords: 'Toy', slug: 'toy', label: 'Electronic toy', plural: 'electronic toys', icon: 'toy', kind: 'eee',
    examples: 'Remote-control cars, robots, train sets, talking toys, hoverboards',
    synonyms: ['remote control car', 'rc car', 'robot', 'toy robot', 'train set', 'electric train', 'hoverboard', 'talking toy', 'music box', 'walkie talkie', 'drone', 'scalextric'],
    lca: lca(0.9333333333, 10.4, 'Toy'),
  },
  {
    ords: 'Hair & beauty item', slug: 'hair-beauty-item', label: 'Hair & beauty gadget', plural: 'hair and beauty gadgets', icon: 'beauty', kind: 'eee',
    examples: 'Shavers, hair straighteners, clippers, curling tongs, electric toothbrushes',
    synonyms: ['shaver', 'electric shaver', 'razor', 'hair straightener', 'straighteners', 'curling tongs', 'curling iron', 'hair clippers', 'clippers', 'trimmer', 'beard trimmer', 'epilator', 'electric toothbrush', 'hot brush'],
    lca: lca(0.672, 10.28, 'Hair & Beauty item'),
  },
  {
    ords: 'Printer/scanner', slug: 'printer-scanner', label: 'Printer or scanner', plural: 'printers and scanners', icon: 'printer', kind: 'eee',
    examples: 'Inkjet and laser printers, scanners, all-in-ones',
    synonyms: ['printer', 'scanner', 'inkjet', 'laser printer', 'all in one printer', 'photo printer', 'label printer'],
    lca: lca(12.4655, 100.69, 'Printer/scanner'),
  },
  {
    ords: 'TV and gaming-related accessories', slug: 'tv-and-gaming-accessories', label: 'TV & video accessory', plural: 'TV and video accessories', icon: 'remote', kind: 'eee',
    examples: 'Remote controls, DVD and video players, set-top boxes, soundbars, controllers',
    synonyms: ['remote control', 'remote', 'dvd player', 'blu-ray player', 'video recorder', 'vcr', 'set top box', 'freeview box', 'soundbar', 'game controller', 'controller', 'home cinema'],
    lca: lca(1.98925, 51.3332, 'TV and gaming-related accessories'),
  },
  {
    ords: 'Battery/charger/adapter', slug: 'battery-charger-adapter', label: 'Charger, adapter or cable', plural: 'chargers, adapters and cables', icon: 'charger', kind: 'eee',
    examples: 'Chargers, power supplies, extension leads, power banks, batteries',
    synonyms: ['charger', 'phone charger', 'laptop charger', 'power supply', 'adapter', 'adaptor', 'extension lead', 'extension cable', 'power strip', 'power bank', 'battery charger', 'transformer', 'charging cable'],
    lca: lca(0.074665, 0.54843, 'Battery/charger/adapter'),
  },
  {
    ords: 'Hi-Fi integrated', slug: 'hi-fi-integrated', label: 'Stereo system', plural: 'stereo systems', icon: 'stereo', kind: 'eee',
    examples: 'All-in-one hi-fi systems, music centres, boomboxes',
    synonyms: ['stereo', 'hi-fi', 'hifi', 'hi fi system', 'music centre', 'music system', 'micro hifi', 'boombox', 'ghetto blaster', 'karaoke machine', 'record player with radio'],
    lca: lca(8.95, 186.5, 'Hi-Fi integrated'),
  },
  {
    ords: 'Mobile', slug: 'mobile', label: 'Mobile phone', plural: 'mobile phones', icon: 'phone', kind: 'eee',
    examples: 'Smartphones and basic mobile phones',
    synonyms: ['phone', 'mobile phone', 'smartphone', 'cell phone', 'cellphone', 'iphone', 'android', 'samsung galaxy', 'pixel'],
    lca: lca(0.1514615385, 50.51430556, 'Mobile'),
  },
  {
    ords: 'Flat screen', slug: 'flat-screen', label: 'TV or monitor', plural: 'TVs and monitors', icon: 'tv', kind: 'eee',
    examples: 'Flat-screen TVs and computer monitors',
    synonyms: ['tv', 'television', 'telly', 'smart tv', 'monitor', 'computer monitor', 'lcd tv', 'led tv', 'flat screen tv', 'screen'],
    lca: lca(5.228440541, 343.4929444, 'Flat screen 22-24 inch'),
    lcaNote: 'Restart Project average for 22–24 inch flat screens, the size class with the most data.',
  },
  {
    ords: 'Tablet', slug: 'tablet', label: 'Tablet or e-reader', plural: 'tablets and e-readers', icon: 'tablet', kind: 'eee',
    examples: 'iPads, Android tablets, Kindles and other e-readers',
    synonyms: ['ipad', 'tablet', 'kindle', 'e-reader', 'ereader', 'galaxy tab', 'fire tablet'],
    lca: lca(0.773375, 114.4902651, 'Tablet'),
  },
  {
    ords: 'Headphones', slug: 'headphones', label: 'Headphones', plural: 'headphones', icon: 'headphones', kind: 'eee',
    examples: 'Headphones, earphones, earbuds, headsets',
    synonyms: ['earphones', 'earbuds', 'headset', 'airpods', 'in ear headphones', 'wireless headphones'],
    lca: lca(0.4, 3, 'Headphones'),
  },
  {
    ords: 'Hair dryer', slug: 'hair-dryer', label: 'Hair dryer', plural: 'hair dryers', icon: 'dryer', kind: 'eee',
    examples: 'Hair dryers and hot-air stylers',
    synonyms: ['hairdryer', 'blow dryer', 'hair drier', 'diffuser', 'hot air styler'],
    lca: lca(0.672, 10.28, 'Hair & Beauty item'),
    lcaNote: 'No separate Restart Project figure, so this uses the hair & beauty average.',
  },
  {
    ords: 'Fan', slug: 'fan', label: 'Fan', plural: 'fans', icon: 'fan', kind: 'eee',
    examples: 'Desk, pedestal, tower and ceiling fans',
    synonyms: ['desk fan', 'pedestal fan', 'tower fan', 'ceiling fan', 'electric fan', 'dyson fan'],
    lca: lca(3.8954, 15.6, 'Fan'),
  },
  {
    ords: 'Handheld entertainment device', slug: 'handheld-entertainment-device', label: 'Music player or handheld console', plural: 'music players and handheld consoles', icon: 'gamepad', kind: 'eee',
    examples: 'Walkmans, MP3 players, iPods, Game Boys, Bluetooth speakers',
    synonyms: ['walkman', 'discman', 'mp3 player', 'ipod', 'game boy', 'gameboy', 'nintendo ds', 'nintendo switch', 'psp', 'bluetooth speaker', 'portable speaker', 'dictaphone'],
    lca: lca(0.1369714286, 22.70666667, 'Handheld entertainment device'),
  },
  {
    ords: 'PC accessory', slug: 'pc-accessory', label: 'Computer accessory', plural: 'computer accessories', icon: 'mouse', kind: 'eee',
    examples: 'Keyboards, mice, external drives, routers, webcams',
    synonyms: ['keyboard', 'computer keyboard', 'mouse', 'computer mouse', 'external hard drive', 'hard drive', 'router', 'modem', 'webcam', 'usb stick', 'docking station', 'trackpad'],
    lca: lca(0.435, 15.9353952, 'PC Accessory'),
  },
  {
    ords: 'Paper shredder', slug: 'paper-shredder', label: 'Paper shredder', plural: 'paper shredders', icon: 'shredder', kind: 'eee',
    examples: 'Home and office paper shredders',
    synonyms: ['shredder'],
    lca: lca(3.8, 59.5, 'Paper shredder'),
  },
  {
    ords: 'Aircon/dehumidifier', slug: 'aircon-dehumidifier', label: 'Dehumidifier or air purifier', plural: 'dehumidifiers and air purifiers', icon: 'air', kind: 'eee',
    examples: 'Dehumidifiers, humidifiers, air purifiers, portable air conditioners',
    synonyms: ['dehumidifier', 'humidifier', 'air purifier', 'air conditioner', 'aircon', 'air con', 'air cooler', 'portable air conditioner'],
    lca: lca(7.6, 99.40666667, 'Aircon/Dehumidifier'),
  },
  {
    ords: 'Desktop computer', slug: 'desktop-computer', label: 'Desktop computer', plural: 'desktop computers', icon: 'desktop', kind: 'eee',
    examples: 'Tower PCs, all-in-ones, iMacs, mini PCs',
    synonyms: ['desktop', 'pc', 'computer', 'tower', 'imac', 'all in one pc', 'mini pc', 'mac mini'],
    lca: lca(6.687276, 414.1652222, 'Desktop computer (mean of small, medium and large)'),
    lcaNote: 'Mean of the Restart Project averages for small, medium and large desktops.',
  },
  {
    ords: 'Digital compact camera', slug: 'digital-compact-camera', label: 'Compact camera', plural: 'compact cameras', icon: 'camera', kind: 'eee',
    examples: 'Point-and-shoot digital cameras',
    synonyms: ['camera', 'digital camera', 'compact camera', 'point and shoot'],
    lca: lca(0.4826, 29.726, 'Digital Compact Camera'),
  },
  {
    ords: 'Projector', slug: 'projector', label: 'Projector', plural: 'projectors', icon: 'projector', kind: 'eee',
    examples: 'Video, data and slide projectors',
    synonyms: ['beamer', 'slide projector', 'overhead projector', 'video projector'],
    lca: lca(2.678, 57.57666667, 'Projector'),
  },
  {
    ords: 'Games console', slug: 'games-console', label: 'Games console', plural: 'games consoles', icon: 'console', kind: 'eee',
    examples: 'PlayStation, Xbox, Nintendo and retro consoles',
    synonyms: ['playstation', 'ps4', 'ps5', 'ps3', 'xbox', 'nintendo', 'wii', 'console', 'game console', 'switch console'],
    lca: lca(3.2196, 140.67375, 'Games console'),
  },
  {
    ords: 'Musical instrument', slug: 'musical-instrument', label: 'Electronic instrument', plural: 'electronic instruments', icon: 'music', kind: 'eee',
    examples: 'Electric keyboards and pianos, electric guitars, synthesizers, amps',
    synonyms: ['keyboard', 'electric piano', 'digital piano', 'electric guitar', 'guitar', 'synthesizer', 'synth', 'guitar amp', 'drum machine', 'organ'],
    lca: lca(17.7, null, 'Musical instrument'),
    lcaNote: 'Restart Project average weight; no carbon figure is available for this category.',
  },
  {
    ords: 'DSLR/video camera', slug: 'dslr-video-camera', label: 'DSLR or video camera', plural: 'DSLR and video cameras', icon: 'video', kind: 'eee',
    examples: 'DSLRs, mirrorless cameras, camcorders',
    synonyms: ['dslr', 'slr', 'camcorder', 'video camera', 'mirrorless camera', 'gopro', 'cine camera'],
    lca: lca(0.585, 16.025, 'DSLR / Video Camera'),
  },
  {
    ords: 'Misc', slug: 'misc-electrical', label: 'Other electrical item', plural: 'other electrical items', icon: 'misc', kind: 'eee',
    examples: 'Anything powered that does not fit elsewhere',
    synonyms: ['other electrical', 'electrical item', 'gadget', 'appliance'],
    lca: null,
  },
  {
    ords: 'Unpowered - Textile', slug: 'clothing-textiles', label: 'Clothing & textiles', plural: 'clothing and textiles', icon: 'shirt', kind: 'unpowered',
    examples: 'Trousers, jeans, coats, jumpers, dresses, bags, curtains',
    synonyms: ['clothes', 'clothing', 'trousers', 'pants', 'jeans', 'coat', 'jacket', 'jumper', 'sweater', 'dress', 'skirt', 'shirt', 't-shirt', 'zip', 'zipper', 'hem', 'seam', 'hole', 'tear', 'curtains', 'bag', 'backpack', 'teddy', 'soft toy', 'blanket'],
    lca: lca(0.75, 20.32272625, 'Clothing/textile'),
  },
  {
    ords: 'Unpowered - Household', slug: 'household-non-electric', label: 'Household item (non-electric)', plural: 'non-electric household items', icon: 'home', kind: 'unpowered',
    examples: 'Knives, scissors, garden tools, umbrellas, kitchenware, ornaments',
    synonyms: ['knife', 'knives', 'scissors', 'secateurs', 'pruning shears', 'garden tools', 'shears', 'umbrella', 'pan', 'saucepan', 'tool sharpening', 'sharpening', 'ornament', 'vase', 'picture frame', 'shoes'],
    lca: lca(1.074558824, 19.02127141, 'Misc (non-EEE)'),
    lcaNote: 'Restart Project average for miscellaneous non-electric items.',
  },
  {
    ords: 'Unpowered - Bicycle', slug: 'bicycle', label: 'Bicycle', plural: 'bicycles', icon: 'bike', kind: 'unpowered',
    examples: 'Bikes, scooters and their brakes, gears, chains and tyres',
    synonyms: ['bike', 'bicycle', 'push bike', 'cycle', 'puncture', 'flat tyre', 'brakes', 'gears', 'chain', 'scooter', 'kick scooter', 'tricycle'],
    lca: lca(15.1, 149.6, 'Bicycle'),
  },
  {
    ords: 'Unpowered - Jewellery', slug: 'jewellery', label: 'Jewellery', plural: 'jewellery', icon: 'gem', kind: 'unpowered',
    examples: 'Necklaces, bracelets, earrings, chains, clasps',
    synonyms: ['jewelry', 'necklace', 'bracelet', 'earring', 'earrings', 'ring', 'chain', 'clasp', 'brooch', 'pendant', 'beads'],
    lca: lca(0.05633027523, 3.334411211, 'Jewellery'),
  },
  {
    ords: 'Unpowered - Furniture', slug: 'furniture', label: 'Furniture', plural: 'furniture', icon: 'sofa', kind: 'unpowered',
    examples: 'Chairs, tables, stools, drawers, cabinets',
    synonyms: ['chair', 'table', 'stool', 'drawer', 'drawers', 'cabinet', 'cupboard', 'shelf', 'bookcase', 'sofa', 'wobbly chair', 'desk'],
    lca: lca(29.80769231, 67.13076923, 'Furniture'),
  },
  {
    ords: 'Unpowered - Other', slug: 'other-non-electric', label: 'Other non-electric item', plural: 'other non-electric items', icon: 'box', kind: 'unpowered',
    examples: 'Anything unpowered that does not fit elsewhere',
    synonyms: ['other', 'misc', 'non electric'],
    lca: lca(1.074558824, 19.02127141, 'Misc (non-EEE)'),
    lcaNote: 'Restart Project average for miscellaneous non-electric items.',
  },
];

const BY_ORDS = new Map(CATEGORIES.map((c) => [c.ords, c]));
const BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function categoryByOrds(ords: string): CategoryMeta | undefined {
  return BY_ORDS.get(ords);
}

export function categoryBySlug(slug: string): CategoryMeta | undefined {
  return BY_SLUG.get(slug);
}

/** Estimated benefit of one successful repair, using Restart Project averages. */
export function repairImpact(meta: CategoryMeta): { wasteKg: number; co2eKg: number | null } | null {
  if (!meta.lca) return null;
  const { weightKg, preUseCo2eKg } = meta.lca;
  return {
    wasteKg: weightKg,
    co2eKg: preUseCo2eKg == null ? null : preUseCo2eKg * DISPLACEMENT_RATE,
  };
}
