import { db } from '../../lib/db';
import { hasEntitlement } from '../membership/infrastructure';
export async function galleryItems(userId: string | null) {
  const items = await db.galleryItem.findMany({ include: { gallery: true } });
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
