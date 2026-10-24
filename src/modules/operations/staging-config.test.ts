import {describe,it,expect} from 'vitest';
import {mkdtempSync,mkdirSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {resolveStagingConfig,assertOwnedStagingState,stagingEnvironment,publicStagingStatus,assertProcessIdentity,assertNativeAliasTarget,stagingAdminUrl,assertStagingPortFree,assertNativeStorageMarker} from '../../../scripts/staging-config.mjs';

describe('independent local staging safeguards',()=>{
 it('isolates its paths and ports from the existing preview',()=>{
  const root=mkdtempSync(join(tmpdir(),'traveli-stage-config-'));
  try{const config=resolveStagingConfig(root,{});expect(config.dataDir).toBe(join(config.nativeDir,'data'));expect(config.dataDir).not.toContain('traveli-test-db');expect(config.httpPort).toBe(3100);expect(config.httpsPort).toBe(3443);expect(config.dbPort).toBe(5443);expect(config.host).toBe('127.0.0.1');}
  finally{rmSync(root,{recursive:true,force:true});}
 });
 it.each(['3000','53987','0','-1','99999','3443','abc'])('rejects a colliding or invalid database port %s',(port)=>{
  expect(()=>resolveStagingConfig(process.cwd(),{TRAVELI_STAGING_DB_PORT:port})).toThrow();
 });
 it('refuses a state file pointing to preview or a different owned root',()=>{
  const config=resolveStagingConfig(process.cwd(),{});
  const state={owner:'TRAVELI_LOCAL_STAGING_V1',root:config.root,dataDir:config.dataDir,dbPort:5443,httpPort:3100,httpsPort:3443};
  expect(()=>assertOwnedStagingState(config,state)).not.toThrow();
  expect(()=>assertOwnedStagingState(config,{...state,dataDir:join(tmpdir(),'traveli-test-db','run-eOjp4Z')})).toThrow();
  expect(()=>assertOwnedStagingState(config,{...state,owner:'other'})).toThrow();
  expect(()=>assertOwnedStagingState(config,{...state,dbPort:53987})).toThrow();
 });
 it('does not create files merely when resolving configuration',()=>{
  const root=mkdtempSync(join(tmpdir(),'traveli-stage-empty-'));
  try{resolveStagingConfig(root,{});expect(()=>mkdirSync(join(root,'.local'))).not.toThrow();}finally{rmSync(root,{recursive:true,force:true});}
 });
 it('sets genuine production constraints without enabling local payment',()=>{
  const config=resolveStagingConfig(process.cwd(),{});const env=stagingEnvironment(config,{dbPassword:'unique password/@',authSecret:'a'.repeat(64)});
  expect(env.NODE_ENV).toBe('production');expect(env.APP_URL).toBe('https://localhost:3443');expect(env.PAYMENT_PROVIDER).toBe('external');expect(env.DATABASE_URL).toBe('postgresql://traveli_staging:unique%20password%2F%40@127.0.0.1:5443/traveli_staging');
  expect(env.TRAVELI_BUILD_TARGET).toBe('staging');
 });
 it('does not reveal credentials in status output',()=>{
  const config=resolveStagingConfig(process.cwd(),{});const result=publicStagingStatus(config,{dbPassword:'never-print-me',authSecret:'private',appPid:123});
  expect(JSON.stringify(result)).not.toContain('never-print-me');expect(JSON.stringify(result)).not.toContain('private');expect(result.httpsUrl).toBe('https://localhost:3443');
 });
 it('refuses to stop a reused PID or a process with a different command',()=>{
  const stored={pid:123,created:'2026-10-24T12:00:00.000Z',command:'owned command'};
  expect(()=>assertProcessIdentity(stored,{...stored})).not.toThrow();
  expect(()=>assertProcessIdentity(stored,{...stored,created:'2026-10-24T13:00:00.000Z'})).toThrow();
  expect(()=>assertProcessIdentity(stored,{...stored,command:'unrelated command'})).toThrow();
 });
 it('rejects a data directory redirected outside the workspace',()=>{
  const root=mkdtempSync(join(tmpdir(),'traveli-stage-link-')),outside=mkdtempSync(join(tmpdir(),'traveli-stage-outside-'));
  try{mkdirSync(join(root,'.local','staging'),{recursive:true});symlinkSync(outside,join(root,'.local','staging','data'),process.platform==='win32'?'junction':'dir');expect(()=>resolveStagingConfig(root,{})).toThrow('STAGING_PATH_ESCAPE');}
  finally{rmSync(join(root,'.local','staging','data'),{force:true,recursive:true});rmSync(root,{recursive:true,force:true});rmSync(outside,{recursive:true,force:true});}
 });
 it('refuses to adopt an ASCII native alias owned by a different workspace',()=>{
  const config=resolveStagingConfig(process.cwd(),{});
  expect(()=>assertNativeAliasTarget(config,config.stagingDir)).not.toThrow();
  expect(()=>assertNativeAliasTarget(config,join(tmpdir(),'unrelated-project'))).toThrow('STAGING_NATIVE_ALIAS_MISMATCH');
 });
 it('changes only database name, never the administrator username',()=>{
  const config=resolveStagingConfig(process.cwd(),{});const url=new URL(stagingAdminUrl(config,{dbPassword:'secret',authSecret:'a'.repeat(64)}));
  expect(url.username).toBe('traveli_staging');expect(url.pathname).toBe('/postgres');expect(url.port).toBe('5443');
 });
 it('keeps default runtime binaries in durable owned storage rather than Temp',()=>{
  const config=resolveStagingConfig(process.cwd(),{});expect(config.pgBin).toBe(join(config.nativeDir,'tools','postgres','bin'));
 });
 it('refuses occupied ports without closing the other service',async()=>{
  const server=createServer();await new Promise<void>(accept=>server.listen(0,'127.0.0.1',accept));const address=server.address();if(!address||typeof address==='string')throw new Error('Missing fixture port');
  try{await expect(assertStagingPortFree(address.port)).rejects.toThrow('STAGING_PORT_OCCUPIED');expect(server.listening).toBe(true);}finally{await new Promise<void>(accept=>server.close(()=>accept()));}
  await expect(assertStagingPortFree(address.port)).resolves.toBeUndefined();
 });
 it('requires both the native owner marker and its exact project target',()=>{
  const config=resolveStagingConfig(process.cwd(),{});expect(()=>assertNativeStorageMarker(config,{owner:'other',target:config.stagingDir})).toThrow('UNOWNED_NATIVE_STORAGE');
  expect(()=>assertNativeStorageMarker(config,{owner:'TRAVELI_LOCAL_STAGING_V1',target:config.stagingDir})).not.toThrow();
 });
});
