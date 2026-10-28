import {request} from '@playwright/test';
import {appOrigin} from './origin';
export default async function setup(){const context=await request.newContext({baseURL:appOrigin,timeout:120000});try{for(const path of ['/fa/partners/apply','/fa/account/partner','/fa/admin/partners','/api/auth/get-session']){const r=await context.get(path);if(r.status()!==200)throw new Error(`Partner route readiness failed: ${path} ${r.status()}`);}}finally{await context.dispose();}}
