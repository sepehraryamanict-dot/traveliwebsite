import {beforeEach,expect,test,vi} from 'vitest';
const m=vi.hoisted(()=>({user:vi.fn(),role:vi.fn(),confirm:vi.fn(),read:vi.fn(),settle:vi.fn(),cancel:vi.fn(),requestRefund:vi.fn(),reviewRefund:vi.fn(),executeRefund:vi.fn(),create:vi.fn(),edit:vi.fn(),move:vi.fn(),registerOriginal:vi.fn(),factory:vi.fn(),payment:vi.fn(),refund:vi.fn(),redirect:vi.fn(),refresh:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:m.user,requireRole:m.role}));
vi.mock('../infrastructure/photo-runtime',()=>({photoCheckout:m.factory,photoOrderReader:m,photoOffers:()=>m,photoPayment:m.payment,photoRefund:m.refund}));
vi.mock('next/navigation',()=>({redirect:m.redirect}));vi.mock('next/cache',()=>({revalidatePath:m.refresh}));
import {confirmPhoto,simulatePhoto,cancelPhoto,requestPhotoRefund,reviewPhotoRefund,executePhotoRefund} from '../../../app/fa/account/photos/actions';
import {createPhoto,editPhoto,movePhoto} from '../../../app/fa/admin/photos/actions';
const idle={status:'idle' as const};const form=(values:Record<string,string>={})=>{const data=new FormData();for(const [k,v] of Object.entries(values))data.set(k,v);return data;};
beforeEach(()=>{vi.resetAllMocks();m.user.mockResolvedValue({id:'owner'});m.role.mockResolvedValue({id:'admin'});m.factory.mockReturnValue(m);m.redirect.mockImplementation((path:string)=>{throw new Error(path);});});
test('every photo action independently guards guests before mutation',async()=>{
 m.user.mockRejectedValue(new Error('AUTH_REQUIRED'));m.role.mockRejectedValue(new Error('AUTH_REQUIRED'));
 for(const run of [()=>confirmPhoto('offer','digest','key',idle,form()),()=>simulatePhoto('order','success',idle,form()),()=>cancelPhoto('order',idle,form()),()=>requestPhotoRefund('order',null,idle,form()),()=>reviewPhotoRefund('order',0,'APPROVED',idle,form()),()=>executePhotoRefund('order',idle,form()),()=>createPhoto(idle,form()),()=>editPhoto('offer',1,'original',idle,form()),()=>movePhoto('offer',1,'Review',idle,form())])await expect(run()).rejects.toThrow('/fa/login');
 expect(m.confirm).not.toHaveBeenCalled();expect(m.create).not.toHaveBeenCalled();expect(m.executeRefund).not.toHaveBeenCalled();
});
test('forged price owner or duplicate values cannot reach financial or publication mutations',async()=>{
 for(const key of ['userId','amountMinor','priceMinor'])expect(await confirmPhoto('offer','digest','key',idle,form({[key]:'forged'}))).toMatchObject({code:'VALIDATION'});
 const data=form({reason:'valid reason'});data.append('reason','duplicate');expect(await requestPhotoRefund('order',null,idle,data)).toMatchObject({code:'VALIDATION'});expect(m.confirm).not.toHaveBeenCalled();expect(m.requestRefund).not.toHaveBeenCalled();
});
test('stale publication keeps bounded draft values and never retries',async()=>{
 m.move.mockRejectedValue(new Error('CONFLICT'));expect(await movePhoto('offer',4,'Published',idle,form({reason:'Preserve this reason'}))).toMatchObject({code:'CONFLICT',submittedVersion:4,values:{reason:'Preserve this reason'}});expect(m.move).toHaveBeenCalledTimes(1);expect(m.refresh).not.toHaveBeenCalled();
});
test('quote conflict preserves server digest and pending purchase has explicit feedback',async()=>{
 m.confirm.mockRejectedValue(new Error('CONFLICT'));expect(await confirmPhoto('offer','digest','key',idle,form())).toMatchObject({code:'CONFLICT',submittedDigest:'digest'});
 m.confirm.mockRejectedValue(new Error('PENDING_ORDER_EXISTS'));expect(await confirmPhoto('offer','digest','key',idle,form())).toMatchObject({code:'PENDING_ORDER_EXISTS'});
});
test('local simulation derives exact amount and owner only from the guarded stored order',async()=>{
 m.read.mockResolvedValue({id:'stored',amountMinor:'123456',currency:'IRR'});const simulate=vi.fn(()=>({body:'signed',signature:'proof'}));m.payment.mockReturnValue({simulate});expect(await simulatePhoto('order','success',idle,form())).toMatchObject({status:'success'});
 expect(m.read).toHaveBeenCalledWith('owner','order');expect(simulate).toHaveBeenCalledWith({orderId:'stored',amountMinor:'123456',currency:'IRR',outcome:'success'});expect(m.settle).toHaveBeenCalledWith(expect.anything(),'signed','proof');
});
test('production-disabled simulation stays controlled and cannot settle',async()=>{
 m.factory.mockImplementation(()=>{throw new Error('LOCAL_PAYMENT_DISABLED');});expect(await simulatePhoto('order','success',idle,form())).toMatchObject({code:'UNAVAILABLE'});expect(m.settle).not.toHaveBeenCalled();
});
test('refund review and execution remain separate freshly authorized operations',async()=>{
 expect(await reviewPhotoRefund('order',2,'APPROVED',idle,form({reason:'Review local refund'}))).toMatchObject({status:'success'});expect(m.reviewRefund).toHaveBeenCalledWith('admin','order',{expectedVersion:2,decision:'APPROVED',reason:'Review local refund'});expect(m.executeRefund).not.toHaveBeenCalled();
 m.role.mockRejectedValue(new Error('FORBIDDEN'));expect(await executePhotoRefund('order',idle,form())).toMatchObject({code:'FORBIDDEN'});expect(m.executeRefund).not.toHaveBeenCalled();
});
