import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {LocalProtectedProvider} from '../../src/modules/settlements/infrastructure/local-provider';
afterAll(()=>db.$disconnect());
test('explicit local provider preserves its receipt across restarts, binds the command and is forbidden in production',async()=>{
 const secret='TEST_ONLY-local-transfer-secret-at-least-32-characters',p=new LocalProtectedProvider(db,secret),command={jobId:crypto.randomUUID(),amountMinor:'40',currency:'IRR',destinationReference:'TEST_ONLY-destination'};
 const first=await p.request(command),restarted=new LocalProtectedProvider(db,secret);
 expect(await restarted.lookup(command)).toEqual(first);expect(await restarted.request(command)).toEqual(first);
 expect(restarted.verify(first.raw,first.signature)).toMatchObject({jobId:command.jobId,amountMinor:'40',outcome:'SUCCEEDED'});
 await expect(restarted.request({...command,amountMinor:'41'})).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 expect(()=>p.verify(first.raw,'0'.repeat(64))).toThrow('FORBIDDEN');
 vi.stubEnv('NODE_ENV','production');try{await expect(p.lookup(command)).rejects.toThrow('TEST_PROVIDER_FORBIDDEN');expect(()=>new LocalProtectedProvider(db,secret)).toThrow('TEST_PROVIDER_FORBIDDEN');}finally{vi.unstubAllEnvs();}
});
