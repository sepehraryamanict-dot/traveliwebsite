import {readFile} from 'node:fs/promises';
import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
afterAll(()=>db.$disconnect());
test('additive migration preserves populated legacy records and snapshots',async()=>{
 const sql=await readFile('prisma/migrations/202610190002_storefront_taxonomy/migration.sql','utf8');
 const schema='upgrade_'+crypto.randomUUID().replaceAll('-','');
 const sentinel=new Error('ROLLBACK_DISPOSABLE_UPGRADE_SCHEMA');
 await expect(db.$transaction(async tx=>{
  await tx.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
  await tx.$executeRawUnsafe(`SET LOCAL search_path TO "${schema}"`);
  for(const statement of [
   'CREATE TABLE "users" ("id" TEXT PRIMARY KEY)',
   'CREATE TABLE "MediaAsset" ("id" TEXT PRIMARY KEY)',
   'CREATE TABLE "ProductCategory" ("id" TEXT PRIMARY KEY,"storefront" TEXT NOT NULL,"slug" TEXT NOT NULL,"name" TEXT NOT NULL,UNIQUE("id","storefront"),UNIQUE("storefront","slug"))',
   'CREATE TABLE "Product" ("id" TEXT PRIMARY KEY,"categoryId" TEXT NOT NULL,"publishedRevisionId" TEXT,"snapshot" JSONB NOT NULL)',
   `INSERT INTO "ProductCategory" VALUES ('travel-backpacking','TRAVEL_SHOP','backpacking','Legacy')`,
   `INSERT INTO "Product" VALUES ('existing-product','travel-backpacking','revision-1','{"title":"Published title","categorySlug":"backpacking"}')`,
  ])await tx.$executeRawUnsafe(statement);
  for(const statement of sql.split(';').filter(part=>part.trim()))await tx.$executeRawUnsafe(statement);
  expect(await tx.$queryRawUnsafe('SELECT "id","categoryId","publishedRevisionId","snapshot" FROM "Product"')).toEqual([{id:'existing-product',categoryId:'travel-backpacking',publishedRevisionId:'revision-1',snapshot:{title:'Published title',categorySlug:'backpacking'}}]);
  expect(await tx.$queryRawUnsafe('SELECT "parentId","sortOrder" FROM "ProductCategory"')).toEqual([{parentId:null,sortOrder:0}]);
  throw sentinel;
 },{timeout:15000})).rejects.toBe(sentinel);
});
