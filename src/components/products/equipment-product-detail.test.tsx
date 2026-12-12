import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {PublicProduct} from '../../modules/products/domain/types';
import {EquipmentProductDetail} from './equipment-product-detail';
const product:PublicProduct={id:'actual-pack',storefront:'TRAVEL_SHOP',sku:'PACK',categoryId:'c',categorySlug:'backpacks',categoryName:'کوله‌پشتی',slug:'actual-pack',title:'کوله ثبت‌شده',body:'شرح واقعی',currency:'IRR',seedOnly:false,mediaUrl:'/api/catalog/actual-pack/media',specifications:[{key:'وزن',value:'۲ کیلوگرم'}],publishedAt:new Date()};
test('product design preserves published fields and existing commerce and review slots',()=>{
 const html=renderToStaticMarkup(<EquipmentProductDetail product={product} purchase={<p>purchase-slot</p>} reviews={<p>reviews-slot</p>} related={<p>related-slot</p>} editorial={<p>editorial-slot</p>}/>);
 for(const text of ['کوله ثبت‌شده','شرح واقعی','۲ کیلوگرم','purchase-slot','reviews-slot','related-slot','editorial-slot'])expect(html).toContain(text);
 expect(html).toContain('href="/fa/compare?ids=actual-pack"');expect(html).toContain('role="tablist"');expect(html).not.toContain('۱٫۷۸');expect(html).not.toContain('ارسال سریع');
});
test('missing technical data stays explicit and does not become invented specs',()=>{
 const html=renderToStaticMarkup(<EquipmentProductDetail product={{...product,specifications:[]}}/>);
 expect(html).toContain('مشخصات فنی برای این محصول ثبت نشده است.');expect(html).not.toContain('۵۵ لیتر');
});
test('header rating displays a supplied real summary without a fabricated review count',()=>{
 const html=renderToStaticMarkup(<EquipmentProductDetail product={product} rating={{sum:'48',count:10,average:4.8}}/>);
 expect(html).toContain('equipment-product-rating');expect(html).toContain('۴٫۸');expect(html).toContain('۱۰ ارزیابی');
});
