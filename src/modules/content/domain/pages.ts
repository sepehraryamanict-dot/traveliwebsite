export const pageSlugs = ['about-eli', 'contact'] as const;
export type PageSlug = typeof pageSlugs[number];
export const pageDefinitions: Record<PageSlug, { title: string; path: string }> = {
  'about-eli': { title: 'درباره الی و تراولی', path: '/fa/about-eli' },
  contact: { title: 'ارتباط با تراولی', path: '/fa/contact' },
};
export function contentPublicPath(kind: string, slug: string): string | null {
  if (kind === 'page') return pageSlugs.includes(slug as PageSlug) ? pageDefinitions[slug as PageSlug].path : null;
  if ((kind === 'news' || kind === 'tours') && /^[a-z0-9-]{1,120}$/.test(slug)) return `/fa/${kind}/${slug}`;
  return null;
}
