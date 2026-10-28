import {request} from '@playwright/test';
import {appOrigin} from './origin';
// Compile routes before timing the browser journey; no fixture or policy writes.
export default async function setup(){const context=await request.newContext({baseURL:appOrigin,timeout:120000});try{for(const path of ['/fa/account/partner/orders/readiness','/fa/account/partner/settlements','/fa/account/orders/readiness/issues','/fa/admin/fulfillment','/fa/admin/disputes/readiness','/fa/admin/settlements','/api/auth/get-session']){const started=Date.now(),r=await context.get(path);console.info(`Protected route readiness ${path}: ${r.status()} in ${Date.now()-started}ms`);if(r.status()!==200)throw new Error(`Protected route readiness failed: ${path} ${r.status()}`);}}finally{await context.dispose();}}
