import {startTestDatabase} from '../tests/integration/setup';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
// Production compilation against disposable synthetic data, never the preview DB.
const cluster=await startTestDatabase();
try{
 execFileSync(process.execPath,['node_modules/next/dist/bin/next','build'],{env:{...process.env,DATABASE_URL:cluster.url,TRAVELI_BUILD_TARGET:'e2e',TRAVELI_E2E_RUN_ID:'production-check-'+randomUUID(),NODE_ENV:'production',APP_URL:'http://127.0.0.1:3001',AUTH_SECRET:'TEST_ONLY-production-build-secret-at-least-32-characters',PAYMENT_PROVIDER:'unavailable',PROTECTED_COMMERCE_LAB:'disabled',PROTECTED_LAB_SIGNING_SECRET:'',ELI_APPROVER_USER_ID:''},stdio:'inherit',windowsHide:true});
}catch{process.exitCode=1;}finally{await cluster.stop();}
