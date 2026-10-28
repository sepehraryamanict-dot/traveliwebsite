// All accounts and publications below exist only in a disposable PostgreSQL cluster.
import {startTestDatabase} from '../tests/integration/setup';
import {PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {appOrigin} from '../tests/e2e/origin';
import {randomUUID} from 'node:crypto';
if(process.env.NODE_ENV==='production')throw new Error('Test runner is not allowed in production');
const cluster=await startTestDatabase();
try{
 Object.assign(process.env,{DATABASE_URL:cluster.url,AUTH_SECRET:'test-only-not-production-secret-32-characters',APP_URL:appOrigin,NODE_ENV:'development'});
 const client=new PrismaClient({datasources:{db:{url:cluster.url}}});
 try{const {createAuth}=await import('../src/lib/auth/config');const result=await createAuth(client).api.signUpEmail({body:{name:'الی آزمون، نه حساب واقعی',email:'eli-partners@example.test',password:'Partners-test-password-123'}});process.env.ELI_APPROVER_USER_ID=result.user.id;}finally{await client.$disconnect();}
 execFileSync(process.execPath,['node_modules/@playwright/test/cli.js','test','--config','playwright.partners.config.ts',...process.argv.slice(2)],{env:{...process.env,TRAVELI_BUILD_TARGET:'e2e',TRAVELI_E2E_RUN_ID:'partners-'+randomUUID(),PAYMENT_PROVIDER:'local'},stdio:'inherit',windowsHide:true});
}catch(error){console.error(error instanceof Error?error.message:'Partner browser tests failed');process.exitCode=1;}finally{await cluster.stop();}
