import {createElement} from 'react';
import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({user:vi.fn(),confirm:vi.fn(),read:vi.fn(),cancel:vi.fn(),settle:vi.fn(),review:vi.fn(),runtime:vi.fn(),redirect:vi.fn(),refresh:vi.fn(),simulate:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:mocks.user}));
vi.mock('../infrastructure/checkout-runtime',()=>({physicalCheckout:mocks.runtime,physicalOrderReader:mocks.runtime,physicalLocalProvider:()=>({simulate:mocks.simulate})}));
vi.mock('../infrastructure/operations-runtime',()=>({orderOperations:{read:vi.fn(async()=>({fulfillment:'PAID',version:0,carrier:null,tracking:null,refund:null,events:[]}))}}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:mocks.refresh}),redirect:mocks.redirect,notFound:()=>{throw new Error('NOT_FOUND');}}));vi.mock('next/cache',()=>({revalidatePath:mocks.refresh}));
import {confirmPhysicalOrder,cancelPhysicalOrder,simulatePhysicalPayment} from '../../../app/fa/checkout/actions';
import {CheckoutForm} from '../../../components/commerce/checkout-form';
import {checkoutError} from './checkout-form-state';
test('protected checkout reports closed configuration and idempotency conflicts safely',()=>{expect(checkoutError(new Error('PROTECTED_CHECKOUT_UNAVAILABLE'),new FormData(),'confirm').code).toBe('UNAVAILABLE');expect(checkoutError(new Error('PROTECTED_CART_MIXED'),new FormData(),'confirm').code).toBe('UNAVAILABLE');expect(checkoutError(new Error('IDEMPOTENCY_CONFLICT'),new FormData(),'confirm').code).toBe('CONFLICT');});
import Checkout,{metadata} from '../../../app/fa/checkout/page';
import OrderPage from '../../../app/fa/account/orders/[id]/page';
import {routePolicy} from '../../seo/route-policy';
beforeEach(()=>{vi.resetAllMocks();mocks.user.mockResolvedValue({id:'owner'});mocks.runtime.mockReturnValue(mocks);mocks.redirect.mockImplementation((url:string)=>{throw new Error(url);});});
afterEach(()=>vi.unstubAllEnvs());
const shipping=()=>{const data=new FormData();for(const [key,value] of Object.entries({recipient:'خریدار آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون پلاک یک',postalCode:'1234567890'}))data.set(key,value);return data;};
test('all checkout actions independently guard guests before accessing financial services',async()=>{
 mocks.user.mockRejectedValue(new Error('AUTH_REQUIRED'));
 for(const action of [()=>confirmPhysicalOrder(1,'a'.repeat(64),'request-123456789',{status:'idle'},shipping()),()=>cancelPhysicalOrder('id',{status:'idle'},new FormData()),()=>simulatePhysicalPayment('id','success',{status:'idle'},new FormData())])await expect(action()).rejects.toThrow('/fa/login');
 expect(mocks.runtime).not.toHaveBeenCalled();await expect(Checkout()).rejects.toThrow('/fa/login');expect(mocks.review).not.toHaveBeenCalled();
});
test('forged totals are rejected and stale confirmation retains address without retry',async()=>{
 const data=shipping();data.set('amountMinor','1');expect((await confirmPhysicalOrder(1,'a'.repeat(64),'request-123456789',{status:'idle'},data)).code).toBe('VALIDATION');expect(mocks.confirm).not.toHaveBeenCalled();
 mocks.confirm.mockRejectedValue(new Error('CONFLICT'));const state=await confirmPhysicalOrder(1,'a'.repeat(64),'request-123456789',{status:'idle'},shipping());expect(state).toMatchObject({status:'error',code:'CONFLICT',values:{recipient:'خریدار آزمون',city:'تهران'}});expect(mocks.confirm).toHaveBeenCalledTimes(1);expect(mocks.refresh).not.toHaveBeenCalled();
});
test('local simulation uses owned server amount and empty cart checkout is private',async()=>{
 mocks.read.mockResolvedValue({id:'id',amountMinor:'120',currency:'IRR'});mocks.simulate.mockReturnValue({body:'verified-body',signature:'signature'});
 expect(await simulatePhysicalPayment('id','success',{status:'idle'},new FormData())).toMatchObject({status:'success'});expect(mocks.read).toHaveBeenCalledWith('owner','id');expect(mocks.simulate).toHaveBeenCalledWith({orderId:'id',amountMinor:'120',currency:'IRR',outcome:'success'});expect(mocks.settle).toHaveBeenCalledWith(expect.anything(),'verified-body','signature');
 mocks.review.mockRejectedValue(new Error('EMPTY_CART'));expect(renderToStaticMarkup(await Checkout())).toContain('سبد شما خالی است');expect(metadata.robots).toMatchObject({index:false});expect(routePolicy('/fa/checkout','http://localhost:3000').index).toBe(false);
});
test('production retains existing owned receipts while hiding simulation controls',async()=>{
 vi.stubEnv('NODE_ENV','production');mocks.read.mockResolvedValue({id:'id',number:'TRV-EXISTING',status:'PAID',paymentStatus:'PAID',currency:'IRR',subtotalMinor:'100',taxMinor:'10',shippingMinor:'10',amountMinor:'120',expiresAt:'2026-10-14T10:00:00Z',shipping:{recipient:'خریدار',city:'تهران',address:'نشانی ثبت‌شده',postalCode:'1234567890'},lines:[]});
 const html=renderToStaticMarkup(await OrderPage({params:Promise.resolve({id:'id'})}));expect(html).toContain('TRV-EXISTING');expect(html).not.toContain('شبیه‌سازی پرداخت موفق');expect(mocks.read).toHaveBeenCalledWith('owner','id');
});

test('server checkout cannot accept address input or submit before client action readiness',()=>{
 const html=renderToStaticMarkup(createElement(CheckoutForm,{cartVersion:1,digest:'a'.repeat(64),requestKey:'ready-request-123456'}));
 expect(html).toMatch(/<fieldset[^>]*disabled=""/);
 expect(html).toContain('در حال آماده‌سازی فرم');
});
