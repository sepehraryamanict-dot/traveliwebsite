import { startTestDatabase } from '../tests/integration/setup';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { appOrigin } from '../tests/e2e/origin';
import {randomUUID} from 'node:crypto';
import {discoverBrowserSpecs,partitionBrowserRunners} from './browser-batches.mjs';
async function runStandard(args:string[]){
 const cluster=await startTestDatabase();
 try{execFileSync(process.execPath,['node_modules/@playwright/test/cli.js','test',...args],{env:{...process.env,TRAVELI_BUILD_TARGET:'e2e',TRAVELI_E2E_RUN_ID:'browser-'+randomUUID(),DATABASE_URL:cluster.url,APP_URL:appOrigin,AUTH_SECRET:'test-only-not-production-secret-32-characters',PAYMENT_PROVIDER:'local',NODE_ENV:'development'},stdio:'inherit',windowsHide:true});}
 finally{await cluster.stop();}
}
try{
 const args=process.argv.slice(2),selected=args.filter(arg=>/\.(?:spec|test)\.[cm]?[jt]sx?$/.test(arg));
 // Preserve caller-owned configurations and non-file Playwright filters.
 if(args.some(arg=>arg==='--config'||arg==='-c'||arg.startsWith('--config='))||args.length>0&&!selected.length)await runStandard(args);
 else{
  const options=args.filter(arg=>!selected.includes(arg));
  const suites=partitionBrowserRunners(selected.length?selected:discoverBrowserSpecs(resolve('tests/e2e')).map(file=>'tests/e2e/'+file));
  for(const suite of suites){const forwarded=[...suite.files,...options];if(suite.runner)execFileSync(process.execPath,['node_modules/tsx/dist/cli.mjs',suite.runner,...forwarded],{env:process.env,stdio:'inherit',windowsHide:true});else await runStandard(forwarded);}
 }
}catch(error){console.error(error instanceof Error?error.message:'Browser verification failed');process.exitCode=1;}
