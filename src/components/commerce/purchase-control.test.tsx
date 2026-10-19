import {renderToStaticMarkup} from 'react-dom/server';
import {expect,test,vi} from 'vitest';
const state=vi.hoisted(()=>({ready:true}));
vi.mock('../../lib/db',()=>({db:{}}));
vi.mock('../../app/fa/cart/actions',()=>({addToCart:async()=>({status:'idle'}),changeCart:async()=>({status:'idle'}),removeCart:async()=>({status:'idle'})}));
vi.mock('../../modules/commerce/infrastructure/eligibility',()=>({availabilities:async()=>new Map([['p',{canAdd:true,maxQuantity:2}]])}));
vi.mock('../../modules/commerce/infrastructure/checkout-runtime',()=>({physicalCheckout:()=>{if(!state.ready)throw new Error('LOCAL_PAYMENT_DISABLED');return {};}}));
import {PurchaseControl} from './purchase-control';
test('distinguishes a configured local checkout from unavailable production checkout',async()=>{
 state.ready=true;expect(renderToStaticMarkup(await PurchaseControl({productId:'p'}))).toContain('پرداخت آزمایشی');
 state.ready=false;expect(renderToStaticMarkup(await PurchaseControl({productId:'p'}))).toContain('پرداخت آنلاین فعلاً در دسترس نیست');
});
