import {z} from 'zod';
export const stockAdjustment=z.object({onHand:z.number().int().min(0).max(1000000000),reason:z.string().trim().min(1).max(1000),expectedVersion:z.number().int().min(0).max(2147483646)}).strict();
