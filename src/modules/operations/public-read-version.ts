import type {PrismaClient,Prisma} from '@prisma/client';
import {assertPublicReadSource,type PublicReadSource} from './public-read-cache';
type Reader=Pick<PrismaClient,'$queryRaw'>;
const present=new WeakSet<object>();
async function available(client:Reader){
 if(present.has(client))return true;
 const found=(await client.$queryRaw<{available:boolean}[]>`SELECT to_regclass('"PublicReadVersion"') IS NOT NULL AS available`)[0].available;
 if(found)present.add(client);return found;
}
export async function readPublicReadVersion(client:Reader,source:PublicReadSource):Promise<string|null>{
 assertPublicReadSource(source);if(!await available(client))return null;
 return (await client.$queryRaw<{version:string}[]>`SELECT version::text AS version FROM "PublicReadVersion" WHERE source=${source}`)[0]?.version??'0';
}
/** Inside the same transaction as the public-source mutation. */
export async function bumpPublicReadVersion(tx:Prisma.TransactionClient,source:PublicReadSource){
 assertPublicReadSource(source);if(!await available(tx))return;
 await tx.$executeRaw`INSERT INTO "PublicReadVersion" (source,version) VALUES (${source},1) ON CONFLICT(source) DO UPDATE SET version="PublicReadVersion".version+1`;
}
