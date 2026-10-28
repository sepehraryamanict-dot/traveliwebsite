import {Prisma,type PrismaClient} from '@prisma/client';
import type {ContentState} from '../../content/domain/workflow';
import {transition} from '../../content/domain/workflow';
import {catalogMediaProvider} from '../../products/media';
import type {CollectionChange,CollectionRepository} from '../application/repository';
import type {CollectionInput,CollectionDocument} from '../domain/types';
const include={members:{orderBy:{position:'asc' as const}}};
type Row=Prisma.ProductCollectionGetPayload<{include:typeof include}>;
function definition(row:Row):CollectionInput {return {slug:row.slug,title:row.title,description:row.description,...(row.coverMediaId?{coverMediaId:row.coverMediaId}:{}),productIds:row.members.map(member=>member.productId)};}
function document(row:Row):CollectionDocument{return {...definition(row),id:row.id,state:row.state as ContentState,version:row.version,createdById:row.createdById,publishedAt:row.publishedAt,publishedSlug:row.publishedSlug};}
function fields(input:CollectionInput){return {slug:input.slug,title:input.title,description:input.description,coverMediaId:input.coverMediaId??null};}
async function references(tx:Prisma.TransactionClient,input:CollectionInput,publishing=false){
 const ids=[...input.productIds].sort();
 if(ids.length)await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "Product" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`);
 const rows=await tx.product.findMany({where:{id:{in:ids}}});
 if(rows.length!==ids.length||rows.some(row=>row.storefront!=='JEWELI'))throw new Error('INVALID_COLLECTION_PRODUCT');
 if(publishing){if(!rows.length)throw new Error('EMPTY_COLLECTION');if(rows.some(row=>!row.publishedRevisionId||!row.publishedAt||!row.publishedSlug))throw new Error('UNPUBLISHED_COLLECTION_PRODUCT');}
 if(input.coverMediaId){
  await tx.$queryRaw`SELECT "id" FROM "MediaAsset" WHERE "id"=${input.coverMediaId} FOR SHARE`;
  const media=await tx.mediaAsset.findUnique({where:{id:input.coverMediaId}});
  if(!media||media.visibility!=='public'||catalogMediaProvider.storefrontFor(media.storageKey)!=='JEWELI')throw new Error('INVALID_MEDIA');
 }
}
function mapped(error:unknown):never {
 if(error instanceof Prisma.PrismaClientKnownRequestError){if(error.code==='P2025')throw new Error('NOT_FOUND');if(error.code==='P2002')throw new Error('DUPLICATE_COLLECTION');}
 throw error;
}
export class PrismaCollectionRepository implements CollectionRepository {
 constructor(private database:PrismaClient){}
 async get(id:string){try{return document(await this.database.productCollection.findUniqueOrThrow({where:{id},include}));}catch(error){return mapped(error);}}
 async list(){return (await this.database.productCollection.findMany({include,orderBy:{updatedAt:'desc'}})).map(document);}
 async create(actorId:string,input:CollectionInput){try{return await this.database.$transaction(async tx=>{
  await references(tx,input);
  const row=await tx.productCollection.create({data:{...fields(input),createdById:actorId,members:{create:input.productIds.map((productId,position)=>({productId,position}))}},include});
  await tx.productCollectionRevision.create({data:{collectionId:row.id,version:1,state:'Draft',authorId:actorId,definition:definition(row) as unknown as Prisma.InputJsonValue}});
  await tx.auditEvent.create({data:{actorId,action:'collection.created',resourceId:row.id,metadata:{version:1}}});return document(row);
 });}catch(error){return mapped(error);}}
 async mutate(actorId:string,id:string,expectedVersion:number,change:CollectionChange){try{return await this.database.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "ProductCollection" WHERE "id"=${id} FOR UPDATE`;
  const current=await tx.productCollection.findUniqueOrThrow({where:{id},include});
  if(current.version!==expectedVersion)throw new Error('CONFLICT');
  if(change.kind==='move'&&!(change.next==='Archived'&&current.publishedAt))transition(current.state as ContentState,change.next,['Admin']);
  const input=change.kind==='edit'?change.input:definition(current);
  // Withdrawal must not depend on the continued eligibility of revoked assets.
  if(!(change.kind==='move'&&change.next==='Archived'))await references(tx,input,change.kind==='move'&&change.next==='Published');
  const updated=await tx.productCollection.updateMany({where:{id,version:expectedVersion},data:{...(change.kind==='edit'?{...fields(input),state:'Draft'}:{state:change.next}),version:{increment:1}}});
  if(updated.count!==1)throw new Error('CONFLICT');
  if(change.kind==='edit'){
   await tx.productCollectionMember.deleteMany({where:{collectionId:id}});
   if(input.productIds.length)await tx.productCollectionMember.createMany({data:input.productIds.map((productId,position)=>({collectionId:id,productId,position}))});
  }
  const row=await tx.productCollection.findUniqueOrThrow({where:{id},include});
  const revision=await tx.productCollectionRevision.create({data:{collectionId:id,version:row.version,state:row.state,authorId:actorId,definition:definition(row) as unknown as Prisma.InputJsonValue}});
  if(change.kind==='move'&&change.next==='Published')await tx.productCollection.update({where:{id},data:{publishedRevisionId:revision.id,publishedSlug:row.slug,publishedAt:new Date()}});
  if(change.kind==='move'&&change.next==='Archived')await tx.productCollection.update({where:{id},data:{publishedRevisionId:null,publishedSlug:null,publishedAt:null}});
  await tx.auditEvent.create({data:{actorId,action:`collection.${change.kind==='edit'?'revised':change.next}`,resourceId:id,metadata:{version:row.version}}});
  return document(await tx.productCollection.findUniqueOrThrow({where:{id},include}));
 });}catch(error){return mapped(error);}}
}
