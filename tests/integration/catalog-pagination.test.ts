import {beforeAll,afterAll,test,expect} from 'vitest';
import {Prisma,PrismaClient} from '@prisma/client';
import {readCatalogPage,buildCatalogStatements} from '../../src/modules/products/infrastructure/catalog-page';
import {publishedProducts} from '../../src/modules/products/infrastructure/published';
import {parseCatalogPagination} from '../../src/modules/products/domain/pagination';
import {selectRatedProducts} from '../../src/modules/ratings/domain/catalog';
import type {ProductDefinition} from '../../src/modules/products/domain/types';

const client=new PrismaClient();const key='paged-'+crypto.randomUUID();let rootId:string,childId:string,adminId:string;const rows:{id:string;definition:ProductDefinition}[]=[];
beforeAll(async()=>{
 adminId=(await client.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id;
 rootId=key+'-root';childId=key+'-child';
 await client.productCategory.create({data:{id:rootId,storefront:'TRAVEL_SHOP',slug:rootId,name:'Page root'}});
 await client.productCategory.create({data:{id:childId,storefront:'TRAVEL_SHOP',slug:childId,name:'Page child',parentId:rootId}});
 for(let i=0;i<55;i++){
  const id=key+'-'+String(i).padStart(2,'0'),definition:ProductDefinition={storefront:'TRAVEL_SHOP',categoryId:childId,categorySlug:childId,categoryName:'Published category',sku:id,slug:id,title:'Published '+i,body:'Public body',specifications:[],currency:'IRR',seedOnly:false};
  await client.product.create({data:{id,sku:id,storefront:'TRAVEL_SHOP',categoryId:childId,slug:id,title:'PRIVATE_DRAFT_TITLE',body:'PRIVATE_DRAFT_BODY',createdById:adminId,stock:{create:{}},revisions:{create:{id:id+'-r',version:1,definition:definition as unknown as Prisma.InputJsonValue,state:'Published',authorId:adminId}}}});
  await client.product.update({where:{id},data:{publishedRevisionId:id+'-r',publishedSlug:id,publishedAt:new Date('2026-10-24T00:00:00Z')}});rows.push({id,definition});
 }
 const order=key+'-order';await client.physicalOrder.create({data:{id:order,number:order,userId:adminId,idempotencyKey:order,requestHash:order,snapshot:{},shipping:{},subtotalMinor:55,taxMinor:0,shippingMinor:0,amountMinor:55,currency:'IRR',policyVersion:'fixture',provider:'fixture',providerReference:order,expiresAt:new Date('2027-01-01'),status:'PAID',paymentStatus:'PAID',items:{create:rows.map(row=>({productId:row.id,quantity:1,snapshot:{title:row.definition.title}}))}}});
 for(let i=0;i<rows.length;i++)if(i%3!==0)await client.productRating.create({data:{id:key+'-rating-'+i,productId:rows[i].id,userId:adminId,qualifyingOrderId:order,score:i%2?5:4,visibility:i===4?'HIDDEN':'PUBLISHED'}});
},60000);
afterAll(async()=>client.$disconnect());
const options=(page='1')=>({query:{category:rootId,invalid:false},pagination:parseCatalogPagination({page}),ratingQuery:{sort:'default' as const,invalid:false}});
test('limits transport to24 products, retains published snapshots and counts descendants before paging',async()=>{
 const first=await readCatalogPage('TRAVEL_SHOP',options(),client),second=await readCatalogPage('TRAVEL_SHOP',options('2'),client),last=await readCatalogPage('TRAVEL_SHOP',options('3'),client);
 expect(first.total).toBe(55);expect(first.pageCount).toBe(3);expect(first.items.map(p=>p.id)).toEqual(rows.slice(0,24).map(p=>p.id));expect(second.items.map(p=>p.id)).toEqual(rows.slice(24,48).map(p=>p.id));expect(last.items).toHaveLength(7);
 expect(JSON.stringify(first)).not.toContain('PRIVATE_DRAFT');expect(first.items[0].categoryName).toBe('Published category');
 const beyond=await readCatalogPage('TRAVEL_SHOP',options('4'),client);expect(beyond.total).toBe(55);expect(beyond.items).toHaveLength(0);
});
test('filters and rating-sorts the full eligible set before taking a page and excludes hidden reviews',async()=>{
 const byProductId=Object.fromEntries(rows.map((r,i)=>[r.id,i%3===0||i===4?{count:0,sum:'0',average:null}:{count:1,sum:String(i%2?5:4),average:i%2?5:4}]));
 for(const sort of ['rating','rating-count'] as const){const ratingQuery={sort,minRating:4,invalid:false};const expected=selectRatedProducts(rows,{status:'ready',byProductId},ratingQuery).products;
  const result=await readCatalogPage('TRAVEL_SHOP',{...options('2'),ratingQuery},client);expect(result.ratingStatus).toBe('ready');expect(result.total).toBe(expected.length);expect(result.items.map(p=>p.id)).toEqual(expected.slice(24,48).map(p=>p.id));
 }
});
test('invalid page does not silently fall back to unbounded or first-page results',async()=>{
 const result=await readCatalogPage('TRAVEL_SHOP',{...options(),pagination:parseCatalogPagination({page:['1','2']})},client);expect(result.invalid).toBe(true);expect(result.items).toEqual([]);
});
test('increasing a real fixture to255 products still transfers only24 product bodies',async()=>{
 const baseline=await publishedProducts('TRAVEL_SHOP',{category:rootId,invalid:false});expect(baseline).toHaveLength(55);
 for(let i=55;i<255;i++){
  const id=key+'-'+String(i).padStart(3,'0'),definition={...rows[0].definition,sku:id,slug:id,title:'Larger fixture '+i};
  await client.product.create({data:{id,sku:id,storefront:'TRAVEL_SHOP',categoryId:childId,slug:id,title:'Private draft',body:'PRIVATE',createdById:adminId,revisions:{create:{id:id+'-r',version:1,definition:definition as unknown as Prisma.InputJsonValue,state:'Published',authorId:adminId}}}});
  await client.product.update({where:{id},data:{publishedRevisionId:id+'-r',publishedSlug:id,publishedAt:new Date('2025-01-01')}});
 }
 const page=await readCatalogPage('TRAVEL_SHOP',options(),client);expect(page.total).toBe(255);expect(page.items).toHaveLength(24);
 const sql=buildCatalogStatements('TRAVEL_SHOP',[childId],options(),true);
 const explain=await client.$queryRaw<{'QUERY PLAN':{Plan:{'Actual Rows':number};'Execution Time':number}[]}[]>(Prisma.sql`EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ${sql.items}`);
 const plan=explain[0]['QUERY PLAN'][0];expect(plan.Plan['Actual Rows']).toBe(24);
 console.info(JSON.stringify({check:'bounded-catalog-fixture',sourceProducts:255,oldTransportAt55:baseline.length,newTransport:page.items.length,executionMs:plan['Execution Time'],note:'Local test fixture, not production capacity'}));
},60000);
