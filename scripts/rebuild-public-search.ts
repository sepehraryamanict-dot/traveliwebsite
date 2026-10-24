import {PrismaClient} from '@prisma/client';
import {rebuildPublicSearch} from '../src/modules/search/infrastructure/search-projection';
if(!process.argv.includes('--apply'))throw new Error('Pass --apply with an explicit DATABASE_URL and APP_URL; this modifies only the derived public search model.');
if(!process.env.DATABASE_URL||!process.env.APP_URL)throw new Error('Explicit DATABASE_URL and APP_URL are required');
const target=new URL(process.env.DATABASE_URL);if(!/^postgres(ql)?:$/.test(target.protocol))throw new Error('Invalid database target');
console.info(JSON.stringify({operation:'reconcile-public-search',host:target.hostname,port:target.port,database:target.pathname,appOrigin:new URL(process.env.APP_URL).origin}));
const client=new PrismaClient();try{console.info(JSON.stringify(await rebuildPublicSearch(client,{onProgress:batch=>console.info(JSON.stringify(batch))})));}finally{await client.$disconnect();}
