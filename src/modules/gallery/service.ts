import { db } from '../../lib/db';
import { hasEntitlement } from '../membership/infrastructure';
import {galleryAccessCodes,type GalleryAccess} from './discovery';
import { isGalleryCategory, type GalleryCategory } from './categories';
export async function galleryItems(userId: string | null, access?: GalleryAccess, category?: GalleryCategory) {
  if(access!==undefined&&!Object.hasOwn(galleryAccessCodes,access))throw new Error('INVALID_GALLERY_ACCESS');
  if (category !== undefined && !isGalleryCategory(category)) throw new Error('INVALID_GALLERY_CATEGORY');

  const items = await db.galleryItem.findMany({
    where: {
      ...(access && { gallery: { entitlementCode: galleryAccessCodes[access] } }),
      ...(category && { categorySlug: category }),
    },
    include: { gallery: true },
  });
  return Promise.all(items.map(async item => {
    const base = { id: item.id, title: item.title, publicPreview: item.publicPreview };
    if (!await hasEntitlement(userId, item.gallery.entitlementCode)) return { ...base, locked: true as const };
    return { ...base, locked: false as const, body: item.protectedBody, mediaUrl: `/api/gallery/${item.id}/media` };
  }));
}
export async function protectedMediaKey(userId: string | null, id: string) {
  const item = await db.galleryItem.findUniqueOrThrow({ where: { id }, include: { gallery: true, media: true } });
  if (!await hasEntitlement(userId, item.gallery.entitlementCode)) throw new Error('FORBIDDEN');
  return item.media.storageKey;
}
