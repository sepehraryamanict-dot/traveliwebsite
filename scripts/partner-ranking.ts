import {PrismaClient} from '@prisma/client';
import {rankingCommandInput,runRankingOperation} from '../src/modules/partners/performance/operations';
let client:PrismaClient|undefined;
try{rankingCommandInput(process.argv.slice(2),process.env);client=new PrismaClient();console.log(JSON.stringify(await runRankingOperation(client,process.argv.slice(2),process.env)));}
catch{console.error('Ranking operation failed; verify explicit target, authority, scope, active policy and bounds. No credentials are logged.');process.exitCode=1;}
finally{await client?.$disconnect();}
