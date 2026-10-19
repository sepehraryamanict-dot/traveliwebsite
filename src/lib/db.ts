import { PrismaClient } from '@prisma/client';
const globalDb = globalThis as unknown as { traveliDb?: PrismaClient };
export const db = globalDb.traveliDb ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalDb.traveliDb = db;
