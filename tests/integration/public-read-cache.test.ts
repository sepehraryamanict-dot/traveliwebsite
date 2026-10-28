import {beforeAll,afterAll,expect,test} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {PublicReadCache} from '../../src/modules/operations/public-read-cache';
import {readPublicTaxonomy} from '../../src/modules/products/infrastructure/public-taxonomy';
import {provisionCatalogCategories} from '../../src/modules/products/infrastructure/categories';
import {readContactPageForNavigation} from '../../src/modules/content/infrastructure/site-pages';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
import {bumpPublicReadVersion,readPublicReadVersion} from '../../src/modules/operations/public-read-version';
import {startTestDatabase} from './setup';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
let client:PrismaClient,cluster:Awaited<ReturnType<typeof startTestDatabase>>;
beforeAll(async()=>{cluster=await startTestDatabase();client=new PrismaClient({datasources:{db:{url:cluster.url}}});},60000);
afterAll(async()=>{await client?.$disconnect();await cluster?.stop();});
test('a category provision in another cache instance invalidates a warm cache through the database epoch',async()=>{
 const id='cache-'+crypto.randomUUID(),cache=new PublicReadCache(),category={id,storefront:'TRAVEL_SHOP',slug:id,name:'عنوان نخست'};
 await provisionCatalogCategories(client,[category]);expect((await readPublicTaxonomy('TRAVEL_SHOP',client,cache)).find(c=>c.id===id)?.name).toBe('عنوان نخست');
 const folder=mkdtempSync(join(tmpdir(),'traveli-cache-operator-')),file=join(folder,'categories.json');
 try{writeFileSync(file,JSON.stringify([{...category,name:'عنوان تازه'}]));execFileSync(process.execPath,[resolve('node_modules/tsx/dist/cli.mjs'),resolve('scripts/provision-catalog.ts'),file],{cwd:process.cwd(),env:{...process.env,DATABASE_URL:cluster.url,NODE_ENV:'test'},windowsHide:true,stdio:'pipe',timeout:30000});}
 finally{unlinkSync(file);rmdirSync(folder);}
 expect((await readPublicTaxonomy('TRAVEL_SHOP',client,cache)).find(c=>c.id===id)?.name).toBe('عنوان تازه');
});
test('published contact cache changes on publication, not on private draft edits; rollback does not publish an epoch',async()=>{
 const cache=new PublicReadCache(),repo=new PrismaContentRepository(client),admin=(await client.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id;
 // This fixture owns a separate cluster; it cannot mutate another test's contact.
 if(!await client.content.findUnique({where:{locale_kind_slug:{locale:'fa',kind:'page',slug:'contact'}}}))await client.content.create({data:{kind:'page',locale:'fa',slug:'contact',title:'ارتباط آزمون',body:'PUBLIC_CONTACT_FIXTURE',state:'Published',createdById:admin,publishedTitle:'ارتباط آزمون',publishedBody:'PUBLIC_CONTACT_FIXTURE',publishedAt:new Date(),publishedRevision:1}});
 let row:{id:string;version:number;title:string;body:string;state:string}=await client.content.findUniqueOrThrow({where:{locale_kind_slug:{locale:'fa',kind:'page',slug:'contact'}}});const original={title:row.title,body:row.body};
 const first=await readContactPageForNavigation(client,cache);expect(first).not.toBeNull();
 try{
  row=await repo.mutate(admin,row.id,row.version,{title:row.title,body:'DRAFT_CACHE_TEXT',state:'Draft'});
  expect((await readContactPageForNavigation(client,cache))?.body).toBe(first?.body);
  const version=await readPublicReadVersion(client,'contact:fa');await expect(client.$transaction(async tx=>{await bumpPublicReadVersion(tx,'contact:fa');throw new Error('ROLLBACK_VERSION');})).rejects.toThrow('ROLLBACK_VERSION');
  expect(await readPublicReadVersion(client,'contact:fa')).toBe(version);
  expect((await readContactPageForNavigation(client,cache))?.body).toBe(first?.body);
  row=await repo.mutate(admin,row.id,row.version,{state:'Published'});
  expect((await readContactPageForNavigation(client,cache))?.body).toBe('DRAFT_CACHE_TEXT');
 }finally{row=await client.content.findUniqueOrThrow({where:{id:row.id}});const restored=await repo.mutate(admin,row.id,row.version,{title:original.title,body:original.body,state:'Draft'});await repo.mutate(admin,row.id,restored.version,{state:'Published'});}
});
