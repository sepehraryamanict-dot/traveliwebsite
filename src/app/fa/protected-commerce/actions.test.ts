import {expect,test,vi} from 'vitest';
const stubs=vi.hoisted(()=>({user:vi.fn(),run:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:stubs.user}));
vi.mock('../../../modules/settlements/infrastructure/ui',()=>({runProtectedCommand:stubs.run}));
vi.mock('next/cache',()=>({revalidatePath:()=>{},refresh:()=>{}}));
import {protectedCommand} from './actions';
test('protected action rejects unauthenticated direct calls and does not disclose SQL',async()=>{
 stubs.user.mockRejectedValueOnce(new Error('AUTH_REQUIRED'));
 expect(await protectedCommand({status:'idle'},new FormData())).toMatchObject({status:'error',code:'AUTH_REQUIRED'});
 stubs.user.mockResolvedValueOnce({id:'session-actor'});stubs.run.mockRejectedValueOnce(new Error('private SQL with bank reference'));
 const data=new FormData();data.set('actorId','forged-eli');
 const result=await protectedCommand({status:'idle'},data);
 expect(result.status).toBe('error');expect(JSON.stringify(result)).not.toContain('private SQL');
 expect(stubs.run.mock.calls.at(-1)?.[1]).toBe('session-actor');
});
