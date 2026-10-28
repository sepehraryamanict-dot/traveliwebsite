import { revalidatePath } from 'next/cache';
import {invalidateDestinationConsumers} from '../../destinations/infrastructure';
import { db } from '../../../lib/db';
import { AccommodationService } from '../application/service';
import { PrismaAccommodationRepository } from './repository';
import { accommodationMediaProvider } from '../media';
export const accommodationService = new AccommodationService(new PrismaAccommodationRepository(db), async paths => { for (const path of paths) revalidatePath(path); await invalidateDestinationConsumers([]); });
export async function accommodationMediaOptions() {
  const assets = await db.mediaAsset.findMany({ where: { visibility: 'public', storageKey: { startsWith: 'stays/' } }, select: { id: true, alt: true, storageKey: true }, orderBy: { createdAt: 'desc' }, take: 200 });
  return assets.filter(asset => accommodationMediaProvider.supports(asset.storageKey)).map(({ id, alt }) => ({ id, alt }));
}
