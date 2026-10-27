import {expect,test} from 'vitest';
import {Prisma,PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {startTestDatabase} from '../integration/setup';
import {ratingSchemaFixture} from '../integration/rating-schema-fixture';
test('package B deploys twice without rewriting legacy receipts, ratings or inventing protected income',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610260001_protected_orders',skipSeed:true}),client=new PrismaClient({datasources:{db:{url:cluster.url}}});
 try{
  const f=await ratingSchemaFixture(client),order=await f.order();await client.productRating.create({data:{productId:f.product.id,userId:f.user.id,qualifyingOrderId:order.id,score:4,body:'نظر پیشین محفوظ'}});
  const tables=await client.$queryRaw<{name:string}[]>`SELECT tablename AS name FROM pg_tables WHERE schemaname='public' AND tablename<>'_prisma_migrations' ORDER BY tablename`;
  const sources=await Promise.all(tables.map(async({name})=>({name,columns:await client.$queryRaw<{name:string}[]>`SELECT column_name AS name FROM information_schema.columns WHERE table_schema='public' AND table_name=${name} ORDER BY ordinal_position`})));
  const quote=(s:string)=>'"'+s.replaceAll('"','""')+'"';
  const fingerprint=async()=>Object.fromEntries(await Promise.all(sources.map(async({name,columns})=>[name,(await client.$queryRaw<{hash:string}[]>(Prisma.sql`SELECT md5(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text) AS hash FROM (SELECT ${Prisma.raw(columns.map(c=>quote(c.name)).join(','))} FROM ${Prisma.raw(quote(name))}) t`))[0].hash])));
  const before=await fingerprint();for(let n=0;n<2;n++)execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},stdio:'pipe',windowsHide:true,timeout:60000});
  expect(await fingerprint()).toEqual(before);
  expect(await client.$queryRaw`SELECT count(*)::int AS count FROM "PhysicalOrder" WHERE "discountMinor"<>0`).toEqual([{count:0}]);
  for(const name of ['ProtectionPolicyRevision','ProtectedOrder','SellerAllocation','LedgerTransaction','LedgerEntry','ProtectedCase','ProtectedRefundJob','SellerPayout','FinanceAuthorityRevision','ProtectedLabReceipt'])expect(await client.$queryRaw(Prisma.sql`SELECT count(*)::int AS count FROM ${Prisma.raw('"'+name+'"')}`)).toEqual([{count:0}]);
 }finally{await client.$disconnect();await cluster.stop();}
});
