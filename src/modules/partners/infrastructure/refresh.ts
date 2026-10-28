import {Prisma} from '@prisma/client';
import {syncPublicSearchSource} from '../../search/infrastructure/search-projection';
import {bumpPublicReadVersion} from '../../operations/public-read-version';
/** Same transaction as mutation. Include current AND public supplier on reassignment. */
export async function refreshPartnerPublicSources(tx:Prisma.TransactionClient,resource:{partnerId?:string;listingId?:string}){
 let after='';
 for(;;){
  const rows=await tx.$queryRaw<{id:string;productId:string|null;contentId:string|null}[]>(Prisma.sql`SELECT l.id,l."productId",l."contentId" FROM "PartnerListing" l WHERE l.id>${after} AND ${resource.listingId?Prisma.sql`l.id=${resource.listingId}`:Prisma.sql`EXISTS (SELECT 1 FROM "PartnerListingRevision" r WHERE r."partnerId"=${resource.partnerId} AND r.id IN (l."currentRevisionId",l."publishedRevisionId"))`} ORDER BY l.id LIMIT 50`);
  if(!rows.length)break;
  for(const r of rows){if(r.productId)await syncPublicSearchSource(tx,'product',r.productId);if(r.contentId)await syncPublicSearchSource(tx,'content',r.contentId);}
  after=rows[rows.length-1].id;
 }
 await bumpPublicReadVersion(tx,'partners:fa');
}
