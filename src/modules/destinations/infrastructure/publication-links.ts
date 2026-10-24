import type {Prisma} from '@prisma/client';
import type {PublishedPlaceOwner,SourceKind} from '../domain/types';
import {validateCityPlaceIds} from './geography';
export async function clearPublishedPlaceLinks(tx:Prisma.TransactionClient,kind:SourceKind,id:string){
 if(kind==='stay')await tx.publishedStayPlace.deleteMany({where:{sourceId:id}});
 else if(kind==='souvenir')await tx.publishedSouvenirPlace.deleteMany({where:{sourceId:id}});
 else if(kind==='narrative')await tx.publishedNarrativePlace.deleteMany({where:{sourceId:id}});
 else await tx.publishedTourPlace.deleteMany({where:{sourceId:id}});
}
export async function syncPublishedPlaceLinks(tx:Prisma.TransactionClient,owner:PublishedPlaceOwner,cityIds:string[]){
 await validateCityPlaceIds(tx,cityIds);
 const row=owner.kind==='stay'?await tx.accommodation.findUnique({where:{id:owner.id}}):owner.kind==='souvenir'?await tx.product.findUnique({where:{id:owner.id}}):owner.kind==='narrative'?await tx.narrative.findUnique({where:{id:owner.id}}):await tx.content.findUnique({where:{id:owner.id}});
 if(!row||!row.publishedAt||('revisionId'in owner?(!('publishedRevisionId'in row)||row.publishedRevisionId!==owner.revisionId):(!('publishedRevision'in row)||row.publishedRevision!==owner.revisionVersion||!('kind'in row)||row.kind!=='tours')))throw new Error('STALE_PUBLICATION');
 if(owner.kind==='souvenir'&&(!('storefront'in row)||row.storefront!=='SOUVENIR_SHOP'))throw new Error('INVALID_SOUVENIR');
 await clearPublishedPlaceLinks(tx,owner.kind,owner.id);if(!cityIds.length)return;
 if(owner.kind==='tour'){await tx.publishedTourPlace.createMany({data:cityIds.map(placeId=>({sourceId:owner.id,revisionVersion:owner.revisionVersion,placeId}))});return;}
 const data=cityIds.map(placeId=>({sourceId:owner.id,revisionId:owner.revisionId,placeId}));
 if(owner.kind==='stay')await tx.publishedStayPlace.createMany({data});else if(owner.kind==='souvenir')await tx.publishedSouvenirPlace.createMany({data});else await tx.publishedNarrativePlace.createMany({data});
}
