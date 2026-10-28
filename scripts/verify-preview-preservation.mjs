// Local maintenance evidence: hashes only; never log customer records or credentials.
import {PrismaClient} from '@prisma/client';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [mode,manifestPath,expectedDirectory]=process.argv.slice(2);
assert(['capture','verify'].includes(mode)&&manifestPath&&expectedDirectory,'Expected mode, manifest, data directory');
const url=new URL(process.env.DATABASE_URL);
assert(url.hostname==='127.0.0.1'&&url.pathname==='/traveli_test','Only loopback preview test database is permitted');
const db=new PrismaClient();
const quote=value=>'"'+value.replaceAll('"','""')+'"';
const normalize=value=>value.replaceAll('\\','/').toLowerCase();
try {
 const [{data_directory:directory}]=await db.$queryRawUnsafe('SHOW data_directory');
 assert.equal(normalize(directory),normalize(expectedDirectory),'Wrong PostgreSQL cluster');
 const previous=mode==='verify'?JSON.parse(readFileSync(manifestPath,'utf8')):null;
 if(previous){assert.equal(previous.port,url.port);assert.equal(normalize(previous.directory),normalize(directory));}
 const tables=previous?.tables??await db.$queryRawUnsafe("SELECT table_name AS name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name <> '_prisma_migrations' ORDER BY table_name");
 const results=[];
 for(const table of tables){
  const columns=table.columns??(await db.$queryRawUnsafe('SELECT column_name AS name FROM information_schema.columns WHERE table_schema=\'public\' AND table_name=$1 ORDER BY ordinal_position',table.name)).map(row=>row.name);
  const rows=await db.$queryRawUnsafe('SELECT '+columns.map(quote).join(',')+' FROM public.'+quote(table.name));
  const serialized=rows.map(row=>JSON.stringify(row,(_,value)=>typeof value==='bigint'?value.toString():value)).sort();
  const hash=createHash('sha256').update(JSON.stringify(serialized)).digest('hex');
  const result={name:table.name,columns,count:rows.length,hash};
  if(previous){assert.equal(result.count,table.count,'Row count changed: '+table.name);assert.equal(result.hash,table.hash,'Existing row values changed: '+table.name);}
  results.push(result);
 }
 if(!previous)writeFileSync(manifestPath,JSON.stringify({capturedAt:new Date().toISOString(),directory,port:url.port,tables:results},null,2),{flag:'wx'});
 console.log(JSON.stringify({mode,directory,port:url.port,tables:results.length,rows:results.reduce((sum,row)=>sum+row.count,0),preserved:!!previous}));
} finally {await db.$disconnect();}
