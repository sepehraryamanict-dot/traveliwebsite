import {expect,test} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdirSync,mkdtempSync,cpSync} from 'node:fs';
import {tmpdir,platform,arch} from 'node:os';
import {startTestDatabase} from '../integration/setup';
async function fingerprint(client:PrismaClient){const tables=await client.$queryRaw<{tablename:string}[]>`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`;const snapshot:Record<string,unknown>={};for(const{tablename}of tables)snapshot[tablename]=await client.$queryRawUnsafe(`SELECT to_jsonb(t)::text AS row FROM "${tablename.replaceAll('"','""')}" t ORDER BY to_jsonb(t)::text`);return snapshot;}
test('populated pre-destination database migrates without rewriting legacy records and cold backup restores',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610200001_destinations_geography',skipSeed:true});const database=new PrismaClient({datasources:{db:{url:cluster.url}}});let recovery:PrismaClient|undefined;let sourceRunning=true,restoredRunning=false;let restoredDirectory:string|undefined;
 const bundled=await import(`@embedded-postgres/${platform()==='win32'?'windows':platform()}-${arch()}`);const pgCtl=process.env.TRAVELI_TEST_POSTGRES_BIN?resolve(process.env.TRAVELI_TEST_POSTGRES_BIN,platform()==='win32'?'pg_ctl.exe':'pg_ctl'):bundled.pg_ctl;
 try{
  expect(await database.$queryRaw`SELECT tablename FROM pg_tables WHERE tablename='TravelPlace'`).toEqual([]);
  const actor=await database.user.create({data:{id:'migration-owner',name:'مالک آزمون',email:'migration@example.test'}});
  const content=await database.content.create({data:{kind:'news',locale:'fa',slug:'migration-story',title:'پیش‌نویس خصوصی',body:'PRIVATE',publishedTitle:'متن عمومی فارسی',publishedBody:'LEGACY_PUBLIC_BODY',publishedAt:new Date('2026-01-01'),publishedRevision:1,createdById:actor.id}});
  const before=await database.content.findUnique({where:{id:content.id}});
  execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},stdio:'pipe',windowsHide:true});
  expect(await database.content.findUnique({where:{id:content.id}})).toEqual(before);expect(await database.publishedDestinationPlace.count()).toBe(0);expect(await database.publishedTourPlace.count()).toBe(0);
  const snapshot=await fingerprint(database);await database.$disconnect();await cluster.stop();sourceRunning=false;
  const root=resolve(tmpdir(),'traveli-destination-recovery');mkdirSync(root,{recursive:true});const folder=mkdtempSync(resolve(root,'run-'));const backup=resolve(folder,'backup');restoredDirectory=resolve(folder,'restored');
  cpSync(cluster.directory,backup,{recursive:true,errorOnExist:true,force:false});cpSync(backup,restoredDirectory,{recursive:true,errorOnExist:true,force:false});
  execFileSync(pgCtl,['-D',restoredDirectory,'-l',resolve(folder,'restored.log'),'-o',`-p ${new URL(cluster.url).port} -h 127.0.0.1`,'-w','start'],{stdio:'ignore',windowsHide:true,timeout:30000});restoredRunning=true;recovery=new PrismaClient({datasources:{db:{url:cluster.url}}});
  expect((await recovery.$queryRaw<{data_directory:string}[]>`SHOW data_directory`)[0].data_directory.replaceAll('\\','/')).toBe(restoredDirectory.replaceAll('\\','/'));expect(await fingerprint(recovery)).toEqual(snapshot);
 }finally{await recovery?.$disconnect();await database.$disconnect();if(restoredRunning)execFileSync(pgCtl,['-D',restoredDirectory!,'-m','fast','-w','stop'],{stdio:'ignore',windowsHide:true});if(sourceRunning)await cluster.stop();}
});
