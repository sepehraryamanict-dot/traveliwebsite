import {expect,test,vi} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';
const read=vi.hoisted(()=>vi.fn());vi.mock('../../modules/commerce/infrastructure/eligibility',()=>({availabilities:read}));
vi.mock('../../app/fa/cart/actions',()=>({addToCart:vi.fn(),changeCart:vi.fn(),removeCart:vi.fn()}));
import {PurchaseControl} from './purchase-control';
test('eligible product exposes quantity/add control without exact private stock counters',async()=>{read.mockResolvedValue(new Map([['p',{canAdd:true,maxQuantity:3}]]));const html=renderToStaticMarkup(await PurchaseControl({productId:'p'}));expect(html).toContain('افزودن به سبد');expect(html).toContain('max="3"');expect(html).not.toContain('reserved');expect(html).toContain('رزرو نمی‌کند');});
test('withdrawn product or failed backend leaves a controlled inactive control without raw failures',async()=>{read.mockResolvedValue(new Map([['p',{canAdd:false,maxQuantity:0}]]));expect(renderToStaticMarkup(await PurchaseControl({productId:'p'}))).not.toContain('name="quantity"');const log=vi.spyOn(console,'error').mockImplementation(()=>{});read.mockRejectedValue(new Error('PRIVATE_SQL'));const html=renderToStaticMarkup(await PurchaseControl({productId:'p'}));expect(html).not.toContain('PRIVATE_SQL');expect(html).not.toContain('name="quantity"');expect(log).toHaveBeenCalled();log.mockRestore();});
test('equipment visual variant keeps unavailable purchase disabled and never implies stock',async()=>{
 read.mockResolvedValue(new Map([['p',{canAdd:false,maxQuantity:0}]]));
 const html=renderToStaticMarkup(await PurchaseControl({productId:'p',variant:'equipment'}));
 expect(html).toContain('equipment-purchase-control');expect(html).toContain('disabled=""');expect(html).toContain('فعلاً قابل خرید نیست');expect(html).not.toContain('name="quantity"');
});
