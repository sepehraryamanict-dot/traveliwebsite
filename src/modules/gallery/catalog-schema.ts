import type {PrismaClient} from '@prisma/client';
import {db} from '../../lib/db';
export async function catalogReady(client:Pick<PrismaClient,'$queryRaw'>=db){const rows=await client.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('public."PhotoCategory"') IS NOT NULL AS ready`;return rows[0]?.ready===true;}
