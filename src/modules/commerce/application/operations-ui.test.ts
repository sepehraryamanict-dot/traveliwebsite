import {beforeEach,expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
const mocks=vi.hoisted(()=>({user:vi.fn(),role:vi.fn(),move:vi.fn(),requestRefund:vi.fn(),reviewRefund:vi.fn(),executeRefund:vi.fn(),adminList:vi.fn(),read:vi.fn(),redirect:vi.fn(),refresh:vi.fn(),provider:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:mocks.user,requireRole:mocks.role}));
vi.mock('../infrastructure/operations-runtime',()=>({orderOperations:mocks,localRefundProvider:mocks.provider}));
vi.mock('next/navigation',()=>({redirect:mocks.redirect}));vi.mock('next/cache',()=>({revalidatePath:mocks.refresh}));
import {movePhysicalOrder,requestPhysicalRefund,reviewPhysicalRefund,executePhysicalRefund} from '../../../app/fa/admin/orders/actions';
import AdminOrders from '../../../app/fa/admin/orders/page';
import AdminOrder from '../../../app/fa/admin/orders/[id]/page';
import {OrderProgress} from '../../../components/commerce/order-progress';
beforeEach(()=>{vi.resetAllMocks();mocks.user.mockResolvedValue({id:'owner'});mocks.role.mockResolvedValue({id:'admin'});mocks.redirect.mockImplementation((url:string)=>{throw new Error(url);});});
const form=(extra={})=>{const data=new FormData();for(const [key,value] of Object.entries({reason:'Please review the order',...extra}))data.set(key,String(value));return data;};
test('each operational action independently guards guests before touching repositories',async()=>{
 mocks.user.mockRejectedValue(new Error('AUTH_REQUIRED'));mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));
 for(const run of [()=>movePhysicalOrder('id',0,'PROCESSING',{status:'idle'},form()),()=>requestPhysicalRefund('id',null,{status:'idle'},form()),()=>reviewPhysicalRefund('id',0,'APPROVED',{status:'idle'},form()),()=>executePhysicalRefund('id',{status:'idle'},new FormData())])await expect(run()).rejects.toThrow('/fa/login');
 for(const mock of [mocks.move,mocks.requestRefund,mocks.reviewRefund,mocks.executeRefund])expect(mock).not.toHaveBeenCalled();
});
test('forged financial fields reject; version conflict retains operational input without retry',async()=>{
 expect(await movePhysicalOrder('id',2,'SHIPPED',{status:'idle'},form({amountMinor:'1'}))).toMatchObject({status:'error',code:'VALIDATION'});expect(mocks.move).not.toHaveBeenCalled();
 mocks.move.mockRejectedValue(new Error('CONFLICT'));expect(await movePhysicalOrder('id',2,'SHIPPED',{status:'idle'},form({carrier:'Test carrier',tracking:'TRACK-123'}))).toMatchObject({status:'error',code:'CONFLICT',values:{reason:'Please review the order',tracking:'TRACK-123'}});expect(mocks.move).toHaveBeenCalledTimes(1);expect(mocks.refresh).not.toHaveBeenCalled();
});
test('owner identity and refund version are server bound; members cannot read admin order lists',async()=>{
 mocks.requestRefund.mockResolvedValue({});expect(await requestPhysicalRefund('id',1,{status:'idle'},form())).toMatchObject({status:'success'});expect(mocks.requestRefund).toHaveBeenCalledWith('owner','id',{reason:'Please review the order',expectedVersion:1});
 mocks.role.mockRejectedValue(new Error('FORBIDDEN'));const html=renderToStaticMarkup(await AdminOrders({searchParams:Promise.resolve({})}));expect(html).toContain('دسترسی');expect(mocks.adminList).not.toHaveBeenCalled();
});
test('verified refund stops preparation guidance while preserving the original payment receipt',()=>{
 const html=renderToStaticMarkup(createElement(OrderProgress,{id:'id',status:'PAID',paymentStatus:'PAID',state:{orderId:'id',number:'TRV-ID',admin:null,fulfillment:'PAID',version:0,carrier:null,tracking:null,events:[],refund:{id:'refund',status:'SUCCEEDED',amountMinor:'120',currency:'IRR',version:2}}}));
 expect(html).toContain('ارسال متوقف');expect(html).not.toContain('در انتظار آماده‌سازی');
});
test('role removal between page guard and transactional read produces a controlled denial',async()=>{
 mocks.read.mockRejectedValue(new Error('FORBIDDEN'));
 expect(renderToStaticMarkup(await AdminOrder({params:Promise.resolve({id:'id'})}))).toContain('دسترسی');
});
test('Admin detail displays the retained delivery proof after completion',async()=>{
 mocks.read.mockResolvedValue({orderId:'id',number:'TRV-ID',fulfillment:'COMPLETED',version:5,carrier:'Carrier',tracking:'TRACK-1',refund:null,events:[],admin:{status:'PAID',paymentStatus:'PAID',amountMinor:'120',currency:'IRR',shipping:{recipient:'Recipient',city:'City',address:'Test address',phone:'09123456789',postalCode:'1234567890'},lines:[],deliveryEvidence:'Signed receipt ABC123'}});
 expect(renderToStaticMarkup(await AdminOrder({params:Promise.resolve({id:'id'})}))).toContain('Signed receipt ABC123');
});
