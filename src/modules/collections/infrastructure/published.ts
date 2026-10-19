import type {Prisma} from '@prisma/client';
import {db} from '../../../lib/db';
import {parseCollectionInput} from '../domain/validation';
import type {PublicCollection} from '../domain/types';
import type {PublicProduct} from '../../products/domain/types';
import {publishedProducts} from '../../products/infrastructure/published';
import {catalogMediaProvider} from '../../products/media';
type Row=Prisma.ProductCollectionGetPayload<{include:{publishedRevision:true}}>;
function project(row:Row):PublicCollection|null {
 if(!row.publishedAt||!row.publishedSlug||!row.publishedRevision)return null;
 const snapshot=parseCollectionInput(row.publishedRevision.definition);
 return {...snapshot,id:row.id,publishedAt:row.publishedAt};
}
export async function publishedCollections():Promise<PublicCollection[]>{
 return (await db.productCollection.findMany({where:{publishedRevisionId:{not:null}},include:{publishedRevision:true},orderBy:{publishedAt:'desc'}})).map(project).filter((row):row is PublicCollection=>!!row);
}
export async function publishedCollection(slug:string):Promise<{collection:PublicCollection;products:PublicProduct[]}|null>{
 const row=await db.productCollection.findUnique({where:{publishedSlug:slug},include:{publishedRevision:true}});const collection=row?project(row):null;
 if(!collection)return null;
 const products=new Map((await publishedProducts('JEWELI')).map(p=>[p.id,p]));
 return {collection,products:collection.productIds.flatMap(id=>products.has(id)?[products.get(id)!]:[])};
}
export async function publishedCollectionCoverKey(id:string):Promise<string|null>{
 const row=await db.productCollection.findUnique({where:{id},include:{publishedRevision:true}});const snapshot=row?project(row):null;
 if(!snapshot?.coverMediaId)return null;
 const media=await db.mediaAsset.findUnique({where:{id:snapshot.coverMediaId}});
 return media?.visibility==='public'&&catalogMediaProvider.storefrontFor(media.storageKey)==='JEWELI'?media.storageKey:null;
}
