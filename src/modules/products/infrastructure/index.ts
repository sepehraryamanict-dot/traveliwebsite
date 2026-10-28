import { revalidatePath } from 'next/cache';
import {invalidateDestinationConsumers} from '../../destinations/infrastructure';
import { db } from '../../../lib/db';
import { ProductManagementService } from '../application/service';
import { PrismaProductRepository } from './repository';
import { catalogMediaProvider } from '../media';
import type { Storefront } from '../domain/types';
export const productService = new ProductManagementService(new PrismaProductRepository(db), process.env.SETTLEMENT_CURRENCY ?? 'IRR', async paths => { for (const path of paths) revalidatePath(path); await invalidateDestinationConsumers([]); });
export async function catalogMediaOptions(storefront?: Storefront) {
  const assets = await db.mediaAsset.findMany({ where: { visibility: 'public' }, select: { id: true, alt: true, storageKey: true } });
  return assets.flatMap(asset => { const owner = catalogMediaProvider.storefrontFor(asset.storageKey); return owner && (!storefront || owner === storefront) ? [{ id: asset.id, alt: asset.alt, storefront: owner }] : []; });
}
