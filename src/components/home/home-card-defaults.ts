export const homeCardDefaults = [
  { id: 'stays', title: 'هتل و اقامتگاه', subtitle: '', href: '/fa/stays', color: 'turquoise' },
  { id: 'souvenirs', title: 'کشف سوغات', subtitle: '', href: '/fa/souvenirs', color: 'pink' },
  { id: 'gear', title: 'تجهیزات سفر', subtitle: '', href: '/fa/travel-shop', color: 'sun' },
  { id: 'jeweli', title: 'جووالی', subtitle: 'دست‌ساخته‌های الی', href: '/fa/jeweli', color: 'sun' },
  { id: 'tours', title: 'تور و رویداد', subtitle: '', href: '/fa/tours', color: 'mint' },
  { id: 'gallery', title: 'گالری عکس', subtitle: '', href: '/fa/gallery', color: 'turquoise' },
] as const;

export type HomeCardCopy = { id: string; title: string; subtitle: string };
