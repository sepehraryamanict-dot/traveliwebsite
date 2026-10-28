import {startTestDatabase} from '../tests/integration/setup';
import {PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {appOrigin} from '../tests/e2e/origin';
import {randomUUID} from 'node:crypto';
if(process.env.NODE_ENV==='production')throw new Error('TEST_RUNNER_FORBIDDEN');
const cluster=await startTestDatabase();
try{
 Object.assign(process.env,{DATABASE_URL:cluster.url,AUTH_SECRET:'test-only-not-production-secret-32-characters',APP_URL:appOrigin,NODE_ENV:'development',PAYMENT_PROVIDER:'local',PROTECTED_COMMERCE_LAB:'disabled',PARTNER_RANKING_TEST_SCOPE:'enabled'});delete process.env.PROTECTED_CHECKOUT_POLICY_ID;
 const client=new PrismaClient({datasources:{db:{url:cluster.url}}});try{const {createAuth}=await import('../src/lib/auth/config');const eli=await createAuth(client).api.signUpEmail({body:{name:'الی آزمایش C؛ نه حساب واقعی',email:'eli-ranking@example.test',password:'Ranking-test-password-123'}});process.env.ELI_APPROVER_USER_ID=eli.user.id;}finally{await client.$disconnect();}
 execFileSync(process.execPath,['node_modules/@playwright/test/cli.js','test','--config','playwright.partner-ranking.config.ts',...process.argv.slice(2)],{env:{...process.env,TRAVELI_BUILD_TARGET:'e2e',TRAVELI_E2E_RUN_ID:'ranking-'+randomUUID()},stdio:'inherit',windowsHide:true});
}catch(error){console.error(error instanceof Error?error.message:'Ranking browser failed');process.exitCode=1;}finally{await cluster.stop();}
