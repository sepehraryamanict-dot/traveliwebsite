import {expect,test} from 'vitest';
import {mkdtempSync,mkdirSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import * as guards from '../../../scripts/staging-config.mjs';
test('actual native storage rejects a redirected data, backup or restore path',()=>{
 const root=mkdtempSync(join(tmpdir(),'traveli-native-guard-')),outside=mkdtempSync(join(tmpdir(),'traveli-native-outside-'));
 try{for(const name of ['data','backups','restore','tools']){
  const nativeDir=join(root,name+'-root');mkdirSync(nativeDir);const link=join(nativeDir,name);symlinkSync(outside,link,process.platform==='win32'?'junction':'dir');
  expect(()=>guards.assertNativeStoragePaths({nativeDir})).toThrow('STAGING_NATIVE_PATH_ESCAPE');
  rmSync(link,{recursive:true,force:true});
 }}finally{rmSync(root,{recursive:true,force:true});rmSync(outside,{recursive:true,force:true});}
});
test('native database control rejects stale PID reuse and another cluster command',()=>{
 const config={dataDir:'C:/local/owned/data',pgBin:'C:/local/owned/tools/bin',dbPort:5443};
 const lines=['123',config.dataDir,'1792873591','5443'];
 const executable=join(config.pgBin,process.platform==='win32'?'postgres.exe':'postgres');
 const actual={pid:123,created:new Date(1792873591000).toISOString(),command:`"${executable}" -D "C:/local/owned/data" -p 5443`,executable};
 expect(()=>guards.assertDatabaseProcessIdentity(config,lines,actual)).not.toThrow();
 expect(()=>guards.assertDatabaseProcessIdentity(config,lines,{...actual,created:new Date(1792879991000).toISOString()})).toThrow('STAGING_DATABASE_IDENTITY_MISMATCH');
 expect(()=>guards.assertDatabaseProcessIdentity(config,lines,{...actual,command:'postgres.exe -D C:/other/data'})).toThrow('STAGING_DATABASE_IDENTITY_MISMATCH');
 expect(()=>guards.assertDatabaseProcessIdentity(config,[...lines.slice(0,3),'53987'],actual)).toThrow('STAGING_DATABASE_IDENTITY_MISMATCH');
 expect(()=>guards.assertDatabaseProcessIdentity(config,lines,{...actual,executable:'C:/other/postgres.exe'})).toThrow('STAGING_DATABASE_IDENTITY_MISMATCH');
});
test('native storage rejects a junction in an ancestor, not only the final directory',()=>{
 const root=mkdtempSync(join(tmpdir(),'traveli-native-ancestor-')),outside=mkdtempSync(join(tmpdir(),'traveli-native-target-')),link=join(root,'alias');
 try{mkdirSync(join(outside,'native'));symlinkSync(outside,link,process.platform==='win32'?'junction':'dir');expect(()=>guards.assertNativeStoragePaths({nativeDir:join(link,'native')})).toThrow('STAGING_NATIVE_PATH_ESCAPE');}
 finally{rmSync(link,{force:true,recursive:true});rmSync(root,{force:true,recursive:true});rmSync(outside,{force:true,recursive:true});}
});
test('status never labels a reused application PID as the owned server',()=>{
 const stored={pid:123,created:'2026-10-24T12:00:00Z',command:'owned'};
 expect(guards.matchesProcessIdentity(stored,{...stored,created:'2026-10-25T12:00:00Z',command:'unrelated'})).toBe(false);
 expect(guards.matchesProcessIdentity(stored,stored)).toBe(true);
});
