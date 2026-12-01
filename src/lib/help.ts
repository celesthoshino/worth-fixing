/** Where to get something fixed. All links were checked when this file was written (December 2026). */
export interface HelpLink {
  id: string;
  title: string;
  description: string;
  region: string;
  href: (itemLabel: string) => string;
}

export const HELP_LINKS: readonly HelpLink[] = [
  {
    id: 'repair-cafe',
    title: 'Find a Repair Café',
    description: 'Free, volunteer-run repair events around the world. Bring it along and fix it together.',
    region: 'Worldwide',
    href: () => 'https://www.repaircafe.org/en/visit/',
  },
  {
    id: 'ifixit',
    title: 'Repair guides on iFixit',
    description: 'Free step-by-step guides and spare parts for thousands of models.',
    region: 'Online',
    href: (itemLabel) => `https://www.ifixit.com/Search?query=${encodeURIComponent(itemLabel)}`,
  },
  {
    id: 'restart',
    title: 'Restart Parties',
    description: 'Community repair events run by The Restart Project and partner groups.',
    region: 'UK & beyond',
    href: () => 'https://therestartproject.org/parties/',
  },
  {
    id: 'fixit-clinic',
    title: 'Fixit Clinic',
    description: 'Hands-on community repair clinics, in person and online.',
    region: 'US & online',
    href: () => 'https://www.fixitclinic.org/',
  },
];
