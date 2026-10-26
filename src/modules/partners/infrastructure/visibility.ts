import {Prisma} from '@prisma/client';
type Reader=Pick<Prisma.TransactionClient,'$queryRaw'>;
export type SupplyKind='PRODUCT'|'TOUR'|'STAY';
const targetColumn=(kind:SupplyKind)=>Prisma.raw(kind==='PRODUCT'?'"productId"':kind==='TOUR'?'"contentId"':'"accommodationId"');
/** Probe each read: an absent legacy schema must not be cached across rollout. */
export async function partnerVisibilityAvailable(client:Reader){
 const [schema]=await client.$queryRaw<{listings:boolean;live:boolean}[]>`SELECT to_regclass('"PartnerListing"') IS NOT NULL AS listings,to_regclass('"PartnerLiveSupply"') IS NOT NULL AS live`;
 if(!schema||schema.listings!==schema.live)throw new Error('PARTNER_SCHEMA_NOT_READY');
 return schema.listings;
}
/** Apply BEFORE count/order/page. A public draft retains its last approved pointer. */
export function partnerVisibilitySQL(kind:SupplyKind,id:Prisma.Sql){
 const col=targetColumn(kind);
 return Prisma.sql`(NOT EXISTS (SELECT 1 FROM "PartnerListing" pl WHERE pl.${col}=${id}) OR EXISTS (SELECT 1 FROM "PartnerLiveSupply" pv WHERE pv.${col}=${id} AND (pv."expiresAt" IS NULL OR pv."expiresAt">CURRENT_TIMESTAMP)))`;
}
export async function publicSupplyPredicate(client:Reader,kind:SupplyKind,id:Prisma.Sql){return await partnerVisibilityAvailable(client)?partnerVisibilitySQL(kind,id):Prisma.sql`true`;}
export async function visibleSupplyIds(client:Reader,kind:SupplyKind,ids:string[]){
 if(!ids.length)return new Set<string>();
 if(!await partnerVisibilityAvailable(client))return new Set(ids);
 const rows=await client.$queryRaw<{id:string}[]>(Prisma.sql`SELECT v.id FROM unnest(ARRAY[${Prisma.join([...new Set(ids)])}]::text[]) AS v(id) WHERE ${partnerVisibilitySQL(kind,Prisma.sql`v.id`)}`);
 return new Set(rows.map(r=>r.id));
}
export async function managedProductIds(client:Reader,ids:string[]){
 if(!ids.length||!await partnerVisibilityAvailable(client))return new Set<string>();
 const rows=await client.$queryRaw<{id:string}[]>(Prisma.sql`SELECT "productId" AS id FROM "PartnerListing" WHERE "productId" IN (${Prisma.join(ids)})`);
 return new Set(rows.map(r=>r.id));
}
