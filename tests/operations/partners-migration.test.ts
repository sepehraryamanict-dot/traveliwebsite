import {expect,test} from 'vitest';
import {Prisma,PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {startTestDatabase} from '../integration/setup';
import {ratingSchemaFixture} from '../integration/rating-schema-fixture';

test('partner migrations preserve legacy row fingerprints and never invent suppliers or receipt attribution',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610250001_partner_requests',skipSeed:true}),client=new PrismaClient({datasources:{db:{url:cluster.url}}});
 const tables=['users','Product','ProductRevision','Stock','PhysicalOrder','PhysicalOrderItem','ProductRating'];
 const fingerprints=async()=>Object.fromEntries(await Promise.all(tables.map(async table=>{
  // B adds one neutral legacy column; compare every original field, not a changed
  // JSON shape. Its new value is independently asserted below, never ignored.
  const row=table==='PhysicalOrder'?Prisma.sql`(to_jsonb(t)-'discountMinor')`:Prisma.sql`to_jsonb(t)`;
  return [table,(await client.$queryRaw<{hash:string}[]>(Prisma.sql`SELECT md5(coalesce(jsonb_agg(${row} ORDER BY ${row}::text),'[]'::jsonb)::text) AS hash FROM ${Prisma.raw('"'+table+'"')} t`))[0].hash];
 })));
 try{
  const f=await ratingSchemaFixture(client),category=await client.productCategory.findUniqueOrThrow({where:{id:f.product.categoryId}});
  const definition={sku:f.product.sku,slug:f.product.slug,storefront:'TRAVEL_SHOP',categoryId:category.id,categorySlug:category.slug,categoryName:category.name,title:f.product.title,body:f.product.body,specifications:[],currency:'IRR',priceMinor:'100',seedOnly:false};
  const revision=await client.productRevision.create({data:{productId:f.product.id,version:1,state:'Published',definition,authorId:f.user.id}});
  await client.product.update({where:{id:f.product.id},data:{state:'Published',publishedRevisionId:revision.id,publishedSlug:f.product.slug,publishedAt:new Date(),priceMinor:100n}});
  const order=await f.order();await client.productRating.create({data:{productId:f.product.id,userId:f.user.id,qualifyingOrderId:order.id,score:4,body:'Existing purchase experience'}});
  const before=await fingerprints();
  for(let n=0;n<2;n++)execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},stdio:'pipe',windowsHide:true,timeout:60000});
  expect(await fingerprints()).toEqual(before);
  expect(await client.$queryRaw`SELECT count(*)::int AS count FROM "PhysicalOrder" WHERE "discountMinor"<>0`).toEqual([{count:0}]);
  for(const table of ['PartnerProfile','PartnerSubmission','PartnerListing','PartnerListingApproval'])expect(await client.$queryRaw(Prisma.sql`SELECT count(*)::int AS count FROM ${Prisma.raw('"'+table+'"')}`)).toEqual([{count:0}]);
  expect(await client.$queryRaw`SELECT version::text AS version FROM "PublicReadVersion" WHERE source='partners:fa'`).toEqual([{version:'0'}]);
 }finally{await client.$disconnect();await cluster.stop();}
});
