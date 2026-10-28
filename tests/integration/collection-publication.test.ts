import {afterAll,beforeAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {CollectionManagementService} from '../../src/modules/collections/application/service';
import {PrismaCollectionRepository} from '../../src/modules/collections/infrastructure/repository';
import {publishedCollection,publishedCollections,publishedCollectionCoverKey} from '../../src/modules/collections/infrastructure/published';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
const service=new CollectionManagementService(new PrismaCollectionRepository(db));
const products=new ProductManagementService(new PrismaProductRepository(db),'IRR');let actor:{id:string;roles:string[]};
beforeAll(async()=>{actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id,roles:['Admin']};});
afterAll(()=>db.$disconnect());
async function product(categoryId='jeweli-rings',storefront:'JEWELI'|'TRAVEL_SHOP'='JEWELI') {const slug=crypto.randomUUID();let p=await products.create(actor,{storefront,sku:slug,slug,categoryId,title:'QA collection item',body:'body',specifications:[],currency:'IRR'});for(const state of ['Internal Review','Approved','Published'] as const)p=await products.move(actor,p.id,p.version,state);return p;}
function input(productIds:string[]=[]) {return {slug:'qa-'+crypto.randomUUID(),title:'QA collection',description:'Published story',productIds};}
async function publish(productIds:string[]) {let c=await service.create(actor,input(productIds));for(const state of ['Internal Review','Approved','Published'] as const)c=await service.move(actor,c.id,c.version,state);return c;}
test('curates product types in ordered collections without leaking edits or archived products',async()=>{
 const ring=await product(),necklace=await product('jeweli-necklaces');const c=await publish([necklace.id,ring.id]);
 expect((await publishedCollection(c.slug))?.products.map(p=>p.id)).toEqual([necklace.id,ring.id]);
 const second=await publish([ring.id]);expect((await publishedCollection(second.slug))?.products[0].categoryId).toBe('jeweli-rings');
 const draft=await service.edit(actor,c.id,c.version,{...input([ring.id]),title:'Secret draft'});
 expect((await publishedCollection(c.slug))?.collection.title).toBe('QA collection');expect(await publishedCollection(draft.slug)).toBeNull();
 await products.move(actor,ring.id,ring.version,'Archived');expect((await publishedCollection(c.slug))?.products.map(p=>p.id)).toEqual([necklace.id]);
 await products.move(actor,necklace.id,necklace.version,'Archived');expect((await publishedCollection(c.slug))?.products).toEqual([]);
 await service.move(actor,draft.id,draft.version,'Archived');expect(await publishedCollection(c.slug)).toBeNull();
 expect((await publishedCollections()).some(row=>row.id===c.id)).toBe(false);
});
test('invalid workflow, references and media fail atomically',async()=>{
 const foreign=await product('travel-camping','TRAVEL_SHOP');await expect(service.create(actor,input([foreign.id]))).rejects.toThrow('INVALID_COLLECTION_PRODUCT');
 await expect(service.create(actor,{...input(),coverMediaId:'catalog-travel-sample'})).rejects.toThrow('INVALID_MEDIA');
 const c=await service.create(actor,input());expect(await publishedCollection(c.slug)).toBeNull();
 await expect(service.move(actor,c.id,c.version,'Published')).rejects.toThrow('INVALID_TRANSITION');
 let approved=await service.move(actor,c.id,c.version,'Internal Review');approved=await service.move(actor,c.id,approved.version,'Approved');
 await expect(service.move(actor,c.id,approved.version,'Published')).rejects.toThrow('EMPTY_COLLECTION');
 expect(await db.productCollectionRevision.count({where:{collectionId:c.id}})).toBe(3);
});
test('concurrent edits have one winner and stale attempts leave no revisions',async()=>{
 const c=await service.create(actor,input());const result=await Promise.allSettled(['first','second'].map(title=>service.edit(actor,c.id,c.version,{...input(),title})));
 expect(result.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(result.find(r=>r.status==='rejected')).toMatchObject({reason:{message:'CONFLICT'}});
 expect(await db.productCollectionRevision.count({where:{collectionId:c.id}})).toBe(2);
});
test('rejects a member archived after review without a public pointer or publication audit',async()=>{
 const p=await product();let c=await service.create(actor,input([p.id]));c=await service.move(actor,c.id,c.version,'Internal Review');c=await service.move(actor,c.id,c.version,'Approved');
 await products.move(actor,p.id,p.version,'Archived');await expect(service.move(actor,c.id,c.version,'Published')).rejects.toThrow('UNPUBLISHED_COLLECTION_PRODUCT');
 expect(await publishedCollection(c.slug)).toBeNull();expect(await db.auditEvent.count({where:{resourceId:c.id,action:'collection.Published'}})).toBe(0);
});
test('published pointer belongs to its collection and cover access is publication-bound',async()=>{
 const p=await product();const a=await publish([p.id]);let b=await service.create(actor,{...input([p.id]),coverMediaId:'catalog-jeweli-sample'});
 expect(await publishedCollectionCoverKey(b.id)).toBeNull();for(const state of ['Internal Review','Approved','Published'] as const)b=await service.move(actor,b.id,b.version,state);
 expect(await publishedCollectionCoverKey(b.id)).toBe('catalog/jeweli-sample');
 const revision=await db.productCollectionRevision.findFirstOrThrow({where:{collectionId:b.id}});
 await expect(db.productCollection.update({where:{id:a.id},data:{publishedRevisionId:revision.id}})).rejects.toThrow();
});
test('publication waits for a concurrent product archival and validates the committed reference',async()=>{
 const p=await product();let c=await service.create(actor,input([p.id]));c=await service.move(actor,c.id,c.version,'Internal Review');c=await service.move(actor,c.id,c.version,'Approved');
 const ready=Promise.withResolvers<void>(),release=Promise.withResolvers<void>();
 const archiving=db.$transaction(async tx=>{await tx.product.update({where:{id:p.id},data:{state:'Archived',publishedRevisionId:null,publishedSlug:null,publishedAt:null,version:{increment:1}}});ready.resolve();await release.promise;},{timeout:15000});
 await ready.promise;
 const publishing=service.move(actor,c.id,c.version,'Published').then(value=>({value,error:null}),error=>({value:null,error}));
 try {
  let blocked=false;const deadline=Date.now()+5000;
  while(Date.now()<deadline){const rows=await db.$queryRaw<{waiting:boolean}[]>`SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE wait_event_type='Lock' AND query LIKE '%FROM "Product"%' AND query LIKE '%FOR UPDATE%') AS waiting`;if(rows[0].waiting){blocked=true;break;}await new Promise(resolve=>setTimeout(resolve,10));}
  expect(blocked).toBe(true);
 }finally{release.resolve();await archiving;}
 expect((await publishing).error).toMatchObject({message:'UNPUBLISHED_COLLECTION_PRODUCT'});expect(await publishedCollection(c.slug)).toBeNull();
});
test('withdrawal remains possible after the cover loses its public eligibility',async()=>{
 const p=await product();let c=await service.create(actor,{...input([p.id]),coverMediaId:'catalog-jeweli-alt-sample'});
 for(const state of ['Internal Review','Approved','Published'] as const)c=await service.move(actor,c.id,c.version,state);
 await db.mediaAsset.update({where:{id:'catalog-jeweli-alt-sample'},data:{visibility:'private'}});
 try{
  const archived=await service.move(actor,c.id,c.version,'Archived');expect(archived.publishedAt).toBeNull();expect(await publishedCollection(c.slug)).toBeNull();
  expect(await db.auditEvent.count({where:{resourceId:c.id,action:'collection.Archived'}})).toBe(1);
 }finally{await db.mediaAsset.update({where:{id:'catalog-jeweli-alt-sample'},data:{visibility:'public'}});}
});
