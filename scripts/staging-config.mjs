import {resolve,join,relative,isAbsolute,dirname} from 'node:path';
import {existsSync,realpathSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {createServer} from 'node:net';

export const stagingOwner='TRAVELI_LOCAL_STAGING_V1';
export function resolveStagingConfig(projectRoot,env={}) {
 const root=resolve(projectRoot);const stagingDir=join(root,'.local','staging');
 const port=(key,fallback)=>{const raw=env[key]??String(fallback);if(!/^[1-9]\d{0,4}$/.test(raw)||Number(raw)>65535)throw new Error('INVALID_STAGING_PORT');return Number(raw);};
 const httpPort=port('TRAVELI_STAGING_HTTP_PORT',3100),httpsPort=port('TRAVELI_STAGING_HTTPS_PORT',3443),dbPort=port('TRAVELI_STAGING_DB_PORT',5443);
 const ports=[httpPort,httpsPort,dbPort];if(new Set(ports).size!==3||ports.some(p=>[3000,53987].includes(p)))throw new Error('STAGING_PORT_COLLISION');
 // Existing reparse points must not redirect writes outside this workspace.
 for(const path of [join(root,'.local'),stagingDir,join(stagingDir,'data'),join(stagingDir,'build'),join(stagingDir,'backups')])if(existsSync(path)){
  const target=realpathSync(path);const delta=relative(realpathSync(root),target);
  if(delta.startsWith('..')||isAbsolute(delta))throw new Error('STAGING_PATH_ESCAPE');
 }
 const nativeDir=process.platform==='win32'?join(env.LOCALAPPDATA??process.env.LOCALAPPDATA??tmpdir(),'Traveli','staging-native',createHash('sha256').update(root).digest('hex').slice(0,16)):stagingDir;
 return {root,stagingDir,nativeDir,dataDir:join(nativeDir,'data'),buildDir:join(stagingDir,'build'),host:'127.0.0.1',httpPort,httpsPort,dbPort,
  pgBin:env.TRAVELI_STAGING_PG_BIN??join(nativeDir,'tools','postgres','bin'),
  pgSource:env.TRAVELI_STAGING_PG_SOURCE??join(tmpdir(),'traveli-pg-native-18.4'),
  openssl:env.TRAVELI_STAGING_OPENSSL??(process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl')};
}
export function assertOwnedStagingState(config,state){
 if(!state||state.owner!==stagingOwner||state.root!==config.root||state.dataDir!==config.dataDir||['dbPort','httpPort','httpsPort'].some(k=>state[k]!==config[k]))throw new Error('STAGING_OWNERSHIP_MISMATCH');
}
export function stagingEnvironment(config,secrets){
 if(!secrets||typeof secrets.dbPassword!=='string'||!secrets.dbPassword||typeof secrets.authSecret!=='string'||secrets.authSecret.length<32)throw new Error('INVALID_STAGING_SECRETS');
 return {NODE_ENV:'production',DATABASE_URL:`postgresql://traveli_staging:${encodeURIComponent(secrets.dbPassword)}@127.0.0.1:${config.dbPort}/traveli_staging`,AUTH_SECRET:secrets.authSecret,APP_URL:`https://localhost:${config.httpsPort}`,PAYMENT_PROVIDER:'external',AI_ENABLED:'false',TRAVELI_BUILD_TARGET:'staging'};
}
export function stagingAdminUrl(config,secrets){const url=new URL(stagingEnvironment(config,secrets).DATABASE_URL);url.pathname='/postgres';return url.toString();}
export function publicStagingStatus(config,state){
 return {owner:stagingOwner,httpsUrl:`https://localhost:${config.httpsPort}`,internalUrl:`http://127.0.0.1:${config.httpPort}`,dbPort:config.dbPort,dataDir:config.dataDir,appPid:state?.app?.pid??state?.appPid??null,proxyPid:state?.proxy?.pid??null,commercialReadiness:'blocked-external-payment-not-implemented'};
}
export function assertProcessIdentity(stored,actual){
 if(!stored||!actual||!Number.isSafeInteger(stored.pid)||stored.pid<1||stored.pid!==actual.pid||!stored.created||stored.created!==actual.created||!stored.command||stored.command!==actual.command)throw new Error('STAGING_PROCESS_IDENTITY_MISMATCH');
}
export function matchesProcessIdentity(stored,actual){try{assertProcessIdentity(stored,actual);return true;}catch{return false;}}
export function assertNativeAliasTarget(config,target){if(resolve(target).toLowerCase()!==config.stagingDir.toLowerCase())throw new Error('STAGING_NATIVE_ALIAS_MISMATCH');}
export function assertNativeStorageMarker(config,marker){if(!marker||marker.owner!==stagingOwner)throw new Error('UNOWNED_NATIVE_STORAGE');assertNativeAliasTarget(config,marker.target);}
export function assertNativeStoragePaths(config){
 for(let ancestor=resolve(config.nativeDir);;ancestor=dirname(ancestor)){
  if(lstatSync(ancestor,{throwIfNoEntry:false})?.isSymbolicLink())throw new Error('STAGING_NATIVE_PATH_ESCAPE');
  if(dirname(ancestor)===ancestor)break;
 }
 for(const part of ['', 'data','backups','restore','tools','tools/postgres','tools/postgres/bin','localhost.key','localhost.crt','workspace-owner.json']){
  const path=join(config.nativeDir,part);
  if(lstatSync(path,{throwIfNoEntry:false})?.isSymbolicLink())throw new Error('STAGING_NATIVE_PATH_ESCAPE');
  if(existsSync(path)&&existsSync(config.nativeDir)){
   const delta=relative(realpathSync(config.nativeDir),realpathSync(path));
   if(delta.startsWith('..')||isAbsolute(delta))throw new Error('STAGING_NATIVE_PATH_ESCAPE');
  }
 }
}
export function assertDatabaseProcessIdentity(config,lines,actual){
 const fail=()=>{throw new Error('STAGING_DATABASE_IDENTITY_MISMATCH');};
 const canonical=path=>resolve(path).replaceAll('\\','/').toLowerCase();
 if(!actual||actual.pid!==Number(lines[0])||!lines[1]||canonical(lines[1])!==canonical(config.dataDir)||Number(lines[3])!==config.dbPort)fail();
 if(!actual.executable||canonical(actual.executable)!==canonical(join(config.pgBin,process.platform==='win32'?'postgres.exe':'postgres')))fail();
 const args=(actual.command?.match(/"[^"]*"|\S+/g)??[]).map(arg=>arg.replace(/^"|"$/g,''));
 const dataIndex=args.indexOf('-D');if(dataIndex<0||!args[dataIndex+1]||canonical(args[dataIndex+1])!==canonical(config.dataDir))fail();
 const seconds=Date.parse(actual.created)/1000;
 if(!Number.isFinite(seconds)||!Number.isFinite(Number(lines[2]))||Math.abs(seconds-Number(lines[2]))>3)fail();
}
export async function assertStagingPortFree(port){await new Promise((accept,reject)=>{const server=createServer();server.once('error',()=>reject(new Error(`STAGING_PORT_OCCUPIED_${port}`)));server.listen(port,'127.0.0.1',()=>server.close(()=>accept()));});}
