import { isGalleryCategory, type GalleryCategory } from './categories';

export const galleryAccessCodes = { public: 'gallery.public', vip: 'gallery.vip', exclusive: 'gallery.exclusive' } as const;
export type GalleryAccess = keyof typeof galleryAccessCodes;
export const galleryAccessLabels: Record<GalleryAccess, string> = {
  public: 'عکس‌های عمومی', vip: 'عکس‌های VIP', exclusive: 'عکس‌های اختصاصی',
};
export type GalleryFilters = { access?: GalleryAccess; category?: GalleryCategory; q?: string };
type GalleryQuery = GalleryFilters & { invalid: boolean };
function isGalleryAccess(value: unknown): value is GalleryAccess {
  return typeof value === 'string' && Object.hasOwn(galleryAccessCodes, value);
}
export function parseGalleryQuery({ access, category, q }: Record<string, string | string[] | undefined>): GalleryQuery {
  if ((access !== undefined && !isGalleryAccess(access)) ||
      (category !== undefined && !isGalleryCategory(category)) ||
      (q !== undefined && (typeof q !== 'string' || q.length > 120))) return { invalid: true };
  const search = typeof q === 'string' ? q.trim() : '';
  return { ...(access && { access }), ...(category && { category }), ...(search && { q: search }), invalid: false };
}
export function galleryCatalogHref({ access, category, q }: GalleryFilters = {}) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (access) params.set('access', access);
  if (q) params.set('q', q);
  return `/fa/gallery${params.size ? `?${params}` : ''}#gallery-catalog`;
}

export function removeGalleryFilter(filters: GalleryFilters, key: keyof GalleryFilters): GalleryFilters {
  const remaining = { ...filters };
  delete remaining[key];
  return remaining;
}
export function searchGalleryItems<T extends { title: string; publicPreview: string }>(items: T[], query: string): T[] {
  const normalize = (value: string) => value.normalize('NFKC').replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLocaleLowerCase('fa').trim();
  const needle = normalize(query);
  return needle ? items.filter(item => normalize(`${item.title} ${item.publicPreview}`).includes(needle)) : items;
}
