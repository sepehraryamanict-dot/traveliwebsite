// Local-only production-like harness. Never points at the owner preview database.
import {existsSync,readFileSync,writeFileSync,mkdirSync,openSync,closeSync,unlinkSync,cpSync,lstatSync} from 'node:fs';
import {resolve,dirname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawn} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {createServer as netServer} from 'node:net';
import http from 'node:http';
import https from 'node:https';
import {PrismaClient} from '@prisma/client';
import {resolveStagingConfig,assertOwnedStagingState,stagingEnvironment,publicStagingStatus,assertProcessIdentity,matchesProcessIdentity,stagingOwner,assertNativeStorageMarker,assertNativeStoragePaths,assertDatabaseProcessIdentity,stagingAdminUrl,assertStagingPortFree} from './staging-config.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const config=resolveStagingConfig(root,process.env);
const stateFile=join(config.stagingDir,'state.json'),secretFile=join(config.stagingDir,'secrets.json');
const keyFile=join(config.nativeDir,'localhost.key'),certFile=join(config.nativeDir,'localhost.crt');
const bin=name=>join(config.pgBin,name+(process.platform==='win32'?'.exe':''));
function nativePath(path){if(!relative(config.nativeDir,path).startsWith('..'))return path;const suffix=relative(config.stagingDir,path);if(suffix.startsWith('..'))throw new Error('INVALID_NATIVE_PATH');return join(config.nativeDir,suffix);}
function ensureNativeStorage(){
 assertNativeStoragePaths(config);
 if(process.platform==='win32'&&!/^[\x20-\x7e]+$/.test(config.nativeDir))throw new Error('NATIVE_PG_REQUIRES_ASCII_DIRECTORY');
 const marker=join(config.nativeDir,'workspace-owner.json');
 if(existsSync(config.nativeDir)){if(lstatSync(config.nativeDir).isSymbolicLink()||!existsSync(marker))throw new Error('UNOWNED_NATIVE_STORAGE');assertNativeStorageMarker(config,readJson(marker));return;}
 mkdirSync(config.nativeDir,{recursive:true});writeFileSync(marker,JSON.stringify({owner:stagingOwner,target:config.stagingDir}),{mode:0o600,flag:'wx'});
}
function ensureTools(){
 const commands=['pg_ctl','initdb','postgres'];
 if(commands.some(command=>!existsSync(bin(command)))){
  const destination=dirname(config.pgBin);
  if(existsSync(destination))throw new Error('INCOMPLETE_PG_TOOL_DIRECTORY_REFUSING_OVERWRITE');
  const sourcePostgres=join(config.pgSource,'bin',process.platform==='win32'?'postgres.exe':'postgres');
  if(!existsSync(sourcePostgres))throw new Error('STAGING_PG_TOOLS_MISSING');
  const version=execFileSync(sourcePostgres,['--version'],{windowsHide:true,encoding:'utf8'});if(!/PostgreSQL\) 18\.4\b/.test(version))throw new Error('STAGING_REQUIRES_VERIFIED_PG_18_4');
  mkdirSync(dirname(destination),{recursive:true});cpSync(config.pgSource,destination,{recursive:true,force:false,errorOnExist:true});
 }
 const version=execFileSync(bin('postgres'),['--version'],{windowsHide:true,encoding:'utf8'});if(!/PostgreSQL\) 18\.4\b/.test(version))throw new Error('STAGING_PG_VERSION_MISMATCH');
}
const readJson=path=>JSON.parse(readFileSync(path,'utf8'));
const saveState=state=>writeFileSync(stateFile,JSON.stringify(state,null,2),{mode:0o600});
function owned(){const state=readJson(stateFile);assertOwnedStagingState(config,state);if(existsSync(config.nativeDir))ensureNativeStorage();return state;}
function environment(){return {...process.env,...stagingEnvironment(config,readJson(secretFile)),ELI_APPROVER_USER_ID:''};}
function run(file,args,env=environment(),stdio='inherit'){return execFileSync(file,args,{cwd:root,env,stdio,windowsHide:true,timeout:600000});}
function databaseRunning(dataDir=config.dataDir,port=config.dbPort){
 const pidFile=join(dataDir,'postmaster.pid');if(!existsSync(pidFile))return false;
 const lines=readFileSync(pidFile,'utf8').split(/\r?\n/),pid=Number(lines[0]);
 if(!Number.isSafeInteger(pid)||pid<1)throw new Error('STAGING_DATABASE_IDENTITY_MISMATCH');
 const actual=getProcess(pid);if(!actual)return false;
 assertDatabaseProcessIdentity({...config,dataDir,dbPort:port},lines,actual);return true;
}
function ensureDatabase(){
 owned();if(!existsSync(join(config.dataDir,'PG_VERSION')))throw new Error('STAGING_NOT_INITIALIZED');
 if(databaseRunning())return;
 run(bin('pg_ctl'),['-D',nativePath(config.dataDir),'-l',nativePath(join(config.stagingDir,'postgres.log')),'-o',`-p ${config.dbPort} -h 127.0.0.1`,'-w','start']);
 if(!databaseRunning())throw new Error('STAGING_DATABASE_START_FAILED');
}
function getProcess(pid){
 if(!Number.isSafeInteger(pid)||pid<1)throw new Error('INVALID_PID');
 if(process.platform!=='win32')throw new Error('Local staging process control currently supports this Windows host only');
 const script=`[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $p=Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}'; if($p){@{pid=[int]$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');command=$p.CommandLine;executable=$p.ExecutablePath}|ConvertTo-Json -Compress}`;
 const text=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();return text?JSON.parse(text):null;
}
function stopProcess(record){if(!record)return;const current=getProcess(record.pid);if(!current)return;assertProcessIdentity(record,current);process.kill(record.pid);}
async function freePort(port){
 await assertStagingPortFree(port);
}
async function launch(args,logName){
 const out=openSync(join(config.stagingDir,`${logName}.stdout.log`),'a'),err=openSync(join(config.stagingDir,`${logName}.stderr.log`),'a');
 try{const child=spawn(process.execPath,args,{cwd:root,env:environment(),detached:true,windowsHide:true,stdio:['ignore',out,err]});child.unref();if(!child.pid)throw new Error('STAGING_LAUNCH_FAILED');
  // Process start identity, not a saved PID alone, is required for later stop.
  return getProcess(child.pid)??(()=>{throw new Error('STAGING_PROCESS_EXITED_DURING_START');})();
 }finally{closeSync(out);closeSync(err);}
}
async function waitHttp(port,path='/api/health',attempts=120){
 for(let i=0;i<attempts;i++){
  const ok=await new Promise(accept=>{const req=http.get({hostname:config.host,port,path,timeout:1500},res=>{res.resume();accept(res.statusCode===200);});req.on('error',()=>accept(false));req.on('timeout',()=>{req.destroy();accept(false);});});
  if(ok)return;await new Promise(accept=>setTimeout(accept,250));
 }throw new Error('STAGING_HTTP_START_TIMEOUT');
}
async function initialize(seed){
 let existing=null;
 if(existsSync(stateFile)){
  existing=readJson(stateFile);
  // Only resume the known, never-initialized Unicode-path attempt. No data moves.
  const oldData=join(config.stagingDir,'data');
  if(existing.owner===stagingOwner&&existing.root===config.root&&existing.initialized===false&&existing.dataDir===oldData&&!existsSync(join(oldData,'PG_VERSION'))){existing={...existing,dataDir:config.dataDir};assertOwnedStagingState(config,existing);saveState(existing);}
  else assertOwnedStagingState(config,existing);
 }
 if(existing?.initialized){ensureNativeStorage();ensureTools();console.info('Existing owned staging; init does not reset or reseed it.');return;}
 if(!existing&&(existsSync(config.dataDir)||existsSync(secretFile)))throw new Error('UNOWNED_STAGING_DATA_REFUSING_INIT');
 const existingDatabase=databaseRunning();if(!existingDatabase)await freePort(config.dbPort);await freePort(config.httpPort);await freePort(config.httpsPort);
 run(config.openssl,['version'],process.env,'pipe');
 mkdirSync(config.stagingDir,{recursive:true});
 if(!existing)writeFileSync(secretFile,JSON.stringify({dbPassword:randomBytes(32).toString('hex'),authSecret:randomBytes(48).toString('hex')},null,2),{mode:0o600,flag:'wx'});
 const state=existing??{owner:stagingOwner,root:config.root,dataDir:config.dataDir,dbPort:config.dbPort,httpPort:config.httpPort,httpsPort:config.httpsPort,initialized:false,app:null,proxy:null};saveState(state);ensureNativeStorage();ensureTools();
 const passwordFile=join(config.nativeDir,'init-password.tmp');writeFileSync(passwordFile,readJson(secretFile).dbPassword+'\n',{mode:0o600,flag:'wx'});
 try{if(!existsSync(join(config.dataDir,'PG_VERSION')))run(bin('initdb'),['-D',nativePath(config.dataDir),'--username=traveli_staging',`--pwfile=${nativePath(passwordFile)}`,'--auth=scram-sha-256','--encoding=UTF8','--locale=C']);}finally{if(existsSync(passwordFile))unlinkSync(passwordFile);}
 ensureDatabase();
 const administrator=new PrismaClient({datasources:{db:{url:stagingAdminUrl(config,readJson(secretFile))}}});
 try{const databases=await administrator.$queryRaw`SELECT datname FROM pg_database WHERE datname='traveli_staging'`;if(!databases.length)await administrator.$executeRawUnsafe('CREATE DATABASE traveli_staging');}finally{await administrator.$disconnect();}
 run(process.execPath,[join(root,'node_modules/prisma/build/index.js'),'migrate','deploy']);
 if(seed)run(process.execPath,[join(root,'node_modules/tsx/dist/cli.mjs'),'prisma/seed.ts'],{...environment(),NODE_ENV:'test',SEED_ADMIN_EMAIL:'staging-admin@example.test',SEED_ADMIN_PASSWORD:randomBytes(24).toString('hex')});
 run(config.openssl,['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','30','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1','-keyout',nativePath(keyFile),'-out',nativePath(certFile)],process.env,'pipe');
 state.initialized=true;saveState(state);console.info('Independent staging initialized. No operating-system certificate trust was changed.');
}
async function stop(){
 const state=owned();stopProcess(state.proxy);stopProcess(state.app);state.proxy=null;state.app=null;saveState(state);
 if(databaseRunning())run(bin('pg_ctl'),['-D',nativePath(config.dataDir),'-m','fast','-w','stop']);
 console.info('Owned staging processes stopped; data preserved.');
}
async function start(){
 const state=owned();if(!state.initialized)throw new Error('STAGING_INIT_INCOMPLETE');
 if(!existsSync(join(config.buildDir,'BUILD_ID')))throw new Error('STAGING_BUILD_MISSING');
 for(const key of ['app','proxy']){
  const record=state[key];if(record&&matchesProcessIdentity(record,getProcess(record.pid)))throw new Error('STAGING_ALREADY_RUNNING');
  // Reused/dead PIDs are never killed; discard only our obsolete saved metadata.
  state[key]=null;
 }
 saveState(state);
 await freePort(config.httpPort);await freePort(config.httpsPort);
 // Do not reuse a database port belonging to an unknown cluster.
 if(!databaseRunning())await freePort(config.dbPort);
 ensureDatabase();
 try{
  state.app=await launch([join(root,'node_modules/next/dist/bin/next'),'start','--hostname',config.host,'--port',String(config.httpPort)],'app');saveState(state);
  await waitHttp(config.httpPort);
  state.proxy=await launch([fileURLToPath(import.meta.url),'proxy'],'proxy');saveState(state);
  console.info(JSON.stringify(publicStagingStatus(config,state),null,2));
 }catch(error){if(state.proxy)stopProcess(state.proxy);if(state.app)stopProcess(state.app);state.proxy=null;state.app=null;saveState(state);throw error;}
}
function proxy(){
 owned();
 const server=https.createServer({key:readFileSync(keyFile),cert:readFileSync(certFile)},(req,res)=>{
  // Loopback-only staging proxy, not an internet-facing production edge.
  const host=`localhost:${config.httpsPort}`;
  if(req.headers.host!==host&&req.headers.host!==`127.0.0.1:${config.httpsPort}`){res.writeHead(400);res.end('Invalid staging host');return;}
  const headers={...req.headers,host,'x-forwarded-proto':'https','x-forwarded-host':host,'x-forwarded-for':config.host};
  delete headers['proxy-authorization'];
  const upstream=http.request({hostname:config.host,port:config.httpPort,path:req.url,method:req.method,headers,timeout:30000},reply=>{res.writeHead(reply.statusCode??502,reply.headers);reply.pipe(res);});
  upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('Staging upstream unavailable');});upstream.on('timeout',()=>upstream.destroy());req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
 });
 server.requestTimeout=30000;server.headersTimeout=15000;server.listen(config.httpsPort,config.host,()=>console.info('Local staging HTTPS proxy listening'));
}
async function fingerprint(url=environment().DATABASE_URL){
 const client=new PrismaClient({datasources:{db:{url}}});
 try{const rows=await client.$queryRawUnsafe("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");const digest=createHash('sha256');let count=0;
  for(const {tablename:table} of rows){if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table))throw new Error('UNEXPECTED_TABLE_NAME');const data=await client.$queryRawUnsafe(`SELECT to_jsonb(t)::text AS row FROM "${table}" t ORDER BY to_jsonb(t)::text`);count+=data.length;digest.update(table).update(JSON.stringify(data));}return {tables:rows.length,rows:count,hash:digest.digest('hex')};
 }finally{await client.$disconnect();}
}
async function backup(){
 const state=owned();ensureDatabase();const wasRunning=!!state.app;
 stopProcess(state.proxy);stopProcess(state.app);state.proxy=null;state.app=null;saveState(state);
 const before=await fingerprint();const target=join(config.nativeDir,'backups',`staging-${Date.now()}-${randomBytes(4).toString('hex')}`);
 mkdirSync(target,{recursive:true});
 if(!databaseRunning())throw new Error('STAGING_DATABASE_NOT_RUNNING');
 run(bin('pg_ctl'),['-D',nativePath(config.dataDir),'-m','fast','-w','stop']);
 try{cpSync(config.dataDir,join(target,'data'),{recursive:true,force:false,errorOnExist:true});writeFileSync(join(target,'manifest.json'),JSON.stringify({...before,pgVersion:readFileSync(join(config.dataDir,'PG_VERSION'),'utf8').trim(),kind:'cold-physical-local-only'},null,2));}
 finally{ensureDatabase();if(wasRunning)await start();}
 return {target,...before,kind:'cold-physical-local-only'};
}
async function restoreCheck(){
 const snapshot=await backup();const scratch=join(config.nativeDir,'restore',`check-${Date.now()}-${randomBytes(4).toString('hex')}`);mkdirSync(scratch,{recursive:true});const data=join(scratch,'data');cpSync(join(snapshot.target,'data'),data,{recursive:true,force:false,errorOnExist:true});
 const port=await new Promise((accept,reject)=>{const server=netServer();server.once('error',reject);server.listen(0,config.host,()=>{const address=server.address();server.close(()=>accept(address.port));});});
 run(bin('pg_ctl'),['-D',nativePath(data),'-l',nativePath(join(scratch,'postgres.log')),'-o',`-p ${port} -h 127.0.0.1`,'-w','start']);
 try{const restored=await fingerprint(environment().DATABASE_URL.replace(`:${config.dbPort}/`,`:${port}/`));if(restored.hash!==snapshot.hash||restored.tables!==snapshot.tables)throw new Error('STAGING_RESTORE_MISMATCH');const result={restored:true,scratchDirectory:scratch,...restored,note:'Cold physical clone retained and stopped; no existing database overwritten. Not production PITR evidence.'};writeFileSync(join(scratch,'verification.json'),JSON.stringify(result,null,2));console.info(JSON.stringify(result,null,2));}
 finally{if(databaseRunning(data,port))run(bin('pg_ctl'),['-D',nativePath(data),'-m','fast','-w','stop']);}
}
try{
 const command=process.argv[2];
 if(command==='init')await initialize(process.argv.includes('--seed-synthetic'));
 else if(command==='build'){owned();ensureDatabase();run(process.execPath,[join(root,'node_modules/next/dist/bin/next'),'build']);}
 else if(command==='migrate'){owned();ensureDatabase();run(process.execPath,[join(root,'node_modules/prisma/build/index.js'),'migrate','deploy']);}
 else if(command==='reindex'){owned();ensureDatabase();run(process.execPath,[join(root,'node_modules/tsx/dist/cli.mjs'),'scripts/rebuild-public-search.ts','--apply']);}
 else if(command==='start')await start();
 else if(command==='stop')await stop();
 else if(command==='restart'){await stop();await start();}
 else if(command==='proxy')proxy();
 else if(command==='status'){const state=owned();const result=publicStagingStatus(config,state);result.appRunning=!!(state.app&&matchesProcessIdentity(state.app,getProcess(state.app.pid)));result.proxyRunning=!!(state.proxy&&matchesProcessIdentity(state.proxy,getProcess(state.proxy.pid)));result.databaseRunning=databaseRunning();console.info(JSON.stringify(result,null,2));}
 else if(command==='backup')console.info(JSON.stringify(await backup(),null,2));
 else if(command==='restore-check')await restoreCheck();
 else throw new Error('Usage: node scripts/staging.mjs init [--seed-synthetic] | migrate | reindex | build | start | status | stop | restart | backup | restore-check');
}catch(error){let message=error instanceof Error?error.message:String(error);if(existsSync(secretFile)){try{const secrets=readJson(secretFile);for(const secret of Object.values(secrets))message=message.replaceAll(String(secret),'[REDACTED]');}catch{}}console.error(message);process.exitCode=1;}
