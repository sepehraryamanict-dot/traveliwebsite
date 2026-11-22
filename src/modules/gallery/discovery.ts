import { isGalleryCategory, type GalleryCategory } from './categories';

export const galleryAccessCodes = { public: 'gallery.public', vip: 'gallery.vip', exclusive: 'gallery.exclusive' } as const;
export type GalleryAccess = keyof typeof galleryAccessCodes;
export const galleryAccessLabels: Record<GalleryAccess, string> = {
  public: 'عکس‌های عمومی',
  vip: 'عکس‌های VIP',
  exclusive: 'عکس‌های اختصاصی',
};

type GalleryFilters = { access?: GalleryAccess; category?: GalleryCategory };
type GalleryQuery = GalleryFilters & { invalid: boolean };

function isGalleryAccess(value: unknown): value is GalleryAccess {
  return typeof value === 'string' && Object.hasOwn(galleryAccessCodes, value);
}

export function parseGalleryQuery({ access, category }: Record<string, string | string[] | undefined>): GalleryQuery {
  if ((access !== undefined && !isGalleryAccess(access)) ||
      (category !== undefined && !isGalleryCategory(category))) return { invalid: true };

  return { ...(access && { access }), ...(category && { category }), invalid: false };
}

export function galleryCatalogHref({ access, category }: GalleryFilters = {}) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (access) params.set('access', access);
  return `/fa/gallery${params.size ? `?${params}` : ''}#gallery-catalog`;
}