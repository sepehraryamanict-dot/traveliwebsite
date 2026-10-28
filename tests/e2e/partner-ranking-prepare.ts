import {request} from '@playwright/test';
import {appOrigin} from './origin';
export default async function prepare(){const context=await request.newContext({baseURL:appOrigin,timeout:120000});try{for(const path of ['/fa/admin/partner-ranking','/fa/partners?channel=TRAVEL_SHOP','/api/auth/get-session']){const r=await context.get(path);console.info('Ranking readiness',path,r.status());if(r.status()!==200)throw new Error(`RANKING_READINESS_${r.status()}`);}}finally{await context.dispose();}}
