import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {provisionCatalogCategories} from '../../src/modules/products/infrastructure/categories';
import {catalogTaxonomy} from '../../src/modules/products/domain/taxonomy';
import {publishedProducts} from '../../src/modules/products/infrastructure/published';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
test('parent filtering uses published child category even when the draft moves',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id,roles:['Admin']};
 const service=new ProductManagementService(new PrismaProductRepository(db),'IRR');const slug=crypto.randomUUID();
 const input={sku:slug,storefront:'TRAVEL_SHOP' as const,categoryId:'travel-tents',slug,title:'QA taxonomy',body:'test',specifications:[],currency:'IRR'};
 let p=await service.create(actor,input);for(const state of ['Internal Review','Approved','Published'] as const)p=await service.move(actor,p.id,p.version,state);
 expect((await publishedProducts('TRAVEL_SHOP',{category:'camping',invalid:false})).some(row=>row.id===p.id)).toBe(true);
 const {sku,storefront,...edit}=input;void sku;void storefront;
 await service.edit(actor,p.id,p.version,{...edit,categoryId:'travel-gaiters'});
 expect((await publishedProducts('TRAVEL_SHOP',{category:'tents',invalid:false})).some(row=>row.id===p.id)).toBe(true);
 expect((await publishedProducts('TRAVEL_SHOP',{category:'hiking',invalid:false})).some(row=>row.id===p.id)).toBe(false);
 expect(await publishedProducts('TRAVEL_SHOP',{category:'not-configured',invalid:false})).toEqual([]);
});
afterAll(()=>db.$disconnect());
test('collection schema has independent revision and ordered member persistence',async()=>{
 const rows=await db.$queryRaw<{name:string}[]>`SELECT table_name AS name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('ProductCollection','ProductCollectionRevision','ProductCollectionMember')`;
 expect(rows.map(row=>row.name).sort()).toEqual(['ProductCollection','ProductCollectionMember','ProductCollectionRevision']);
});
test('provisions hierarchy idempotently without touching products or legacy categories',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id,roles:['Admin']};
 const service=new ProductManagementService(new PrismaProductRepository(db),'IRR');const ownedIds:string[]=[];
 for(const [storefront,categoryId] of [['TRAVEL_SHOP','travel-backpacking'],['JEWELI','jeweli-rings']] as const){
  const slug='provision-'+crypto.randomUUID();
  let product=await service.create(actor,{sku:slug,storefront,categoryId,slug,title:'QA provisioning preservation',body:'test',specifications:[],currency:'IRR'});
  for(const state of ['Internal Review','Approved','Published'] as const)product=await service.move(actor,product.id,product.version,state);
  ownedIds.push(product.id);
 }
 // Only this test owns these products. Parallel publication tests may archive
 // their own products while category provisioning runs on the shared database.
 const products=await db.product.findMany({where:{id:{in:ownedIds}},select:{id:true,publishedRevisionId:true,categoryId:true},orderBy:{id:'asc'}});
 await provisionCatalogCategories(db,catalogTaxonomy);
 expect(await provisionCatalogCategories(db,catalogTaxonomy)).toEqual({configured:31,changed:0});
 expect(await db.product.findMany({where:{id:{in:products.map(row=>row.id)}},select:{id:true,publishedRevisionId:true,categoryId:true},orderBy:{id:'asc'}})).toEqual(products);
 expect(await db.productCategory.findUnique({where:{id:'travel-backpacking'}})).not.toBeNull();
 const child=await db.productCategory.findUniqueOrThrow({where:{id:'travel-tents'}});
 expect(child.parentId).toBe('travel-camping');
 await provisionCatalogCategories(db,[{id:child.id,storefront:'TRAVEL_SHOP',slug:'tents',name:'چادر'}]);
 expect((await db.productCategory.findUniqueOrThrow({where:{id:child.id}})).parentId).toBe('travel-camping');
});
test('rejects invalid resulting graphs atomically and audits configuration edits',async()=>{
 const stem='tax-'+crypto.randomUUID(); const parent={id:stem,storefront:'TRAVEL_SHOP',slug:stem,name:'Parent'};
 await provisionCatalogCategories(db,[parent,{...parent,id:stem+'-child',slug:stem+'-child',parentId:stem}]);
 await expect(provisionCatalogCategories(db,[{...parent,parentId:stem+'-child'}])).rejects.toThrow('INVALID_CATEGORY_GRAPH');
 await expect(provisionCatalogCategories(db,[{...parent,id:stem+'-deep',slug:stem+'-deep',parentId:stem+'-child'}])).rejects.toThrow('INVALID_CATEGORY_GRAPH');
 expect(await db.productCategory.findUnique({where:{id:stem+'-deep'}})).toBeNull();
 await expect(provisionCatalogCategories(db,[{...parent,id:stem+'-foreign',storefront:'JEWELI',slug:stem+'-foreign',parentId:stem}])).rejects.toThrow('INVALID_CATEGORY_GRAPH');
 await expect(db.productCategory.create({data:{...parent,id:stem+'-fk',storefront:'JEWELI',slug:stem+'-fk',parentId:stem}})).rejects.toThrow();
 await expect(db.productCategory.update({where:{id:stem},data:{parentId:stem}})).rejects.toThrow();
 const before=await db.auditEvent.count({where:{action:'catalog.category.provisioned',resourceId:stem}});
 await provisionCatalogCategories(db,[{...parent,sortOrder:4}]);
 expect(await db.auditEvent.count({where:{action:'catalog.category.provisioned',resourceId:stem}})).toBe(before+1);
});
