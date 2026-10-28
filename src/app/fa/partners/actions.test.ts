import {expect,it,vi} from 'vitest';
const stubs=vi.hoisted(()=>({user:vi.fn(),command:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:stubs.user}));
vi.mock('../../../modules/partners/infrastructure/ui',()=>({runPartnerCommand:stubs.command}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
import {partnerCommand} from './actions';
it('direct unauthenticated action calls return a safe failure',async()=>{stubs.user.mockRejectedValueOnce(new Error('AUTH_REQUIRED'));expect(await partnerCommand({status:'idle'},new FormData())).toMatchObject({status:'error',code:'AUTH_REQUIRED'});expect(stubs.command).not.toHaveBeenCalled();});
it('does not serialize raw database exceptions or claim a successful write',async()=>{stubs.user.mockResolvedValueOnce({id:'actor'});stubs.command.mockRejectedValueOnce(new Error('internal private SQL'));const f=new FormData();f.set('businessName','محفوظ');const r=await partnerCommand({status:'idle'},f);expect(r).toMatchObject({status:'error',values:{businessName:'محفوظ'}});expect(JSON.stringify(r)).not.toContain('internal private SQL');});
