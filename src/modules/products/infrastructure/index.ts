import { revalidatePath } from 'next/cache';
import { db } from '../../../lib/db';
import { ProductManagementService } from '../application/service';
import { PrismaProductRepository } from './repository';
export const productService = new ProductManagementService(new PrismaProductRepository(db), process.env.SETTLEMENT_CURRENCY ?? 'IRR', async paths => { for (const path of paths) revalidatePath(path); });
