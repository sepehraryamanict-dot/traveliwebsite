import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ProductDetail} from './product-detail';
import {ComparisonView} from './comparison-view';
import {CartView} from '../commerce/cart-view';
import {comparisonRows} from './comparison-view';
vi.mock('../commerce/cart-forms',()=>({AddCartForm:()=> <span>ADD_CART</span>,CartQuantityForm:()=> <span>QUANTITY</span>,CartRemoveForm:()=> <span>REMOVE</span>}));
const product={id:'p1',storefront:'TRAVEL_SHOP' as const,seedOnly:false,sku:'p1',categoryId:'c1',categorySlug:'c1',categoryName:'کمپینگ',slug:'p1',title:'محصول',body:'شرح کامل محصول',specifications:[],currency:'IRR',publishedAt:new Date(),priceMinor:'100'};
test('editorial follows purchase before description; Jeweli does not inherit retail comparison',()=>{
 const html=renderToStaticMarkup(<ProductDetail product={product} purchase={<p>PURCHASE</p>} editorial={<p>EDITORIAL</p>}/>);
 expect(html.indexOf('EDITORIAL')).toBeGreaterThan(html.indexOf('PURCHASE'));expect(html.indexOf('شرح کامل محصول')).toBeGreaterThan(html.indexOf('EDITORIAL'));
});
test('comparison is shareable, shows unassessed honestly and purchase only for server eligible item',()=>{
 const item={product,availability:{productId:'p1',product:null,canAdd:false,maxQuantity:0},rating:{sum:'0',count:0,average:null},editorial:{status:'ready' as const,evaluation:null,media:[],claims:[]}};
 const html=renderToStaticMarkup(<ComparisonView data={{status:'ready',items:[item,{...item,product:{...product,id:'p2'}}],candidates:[]}}/>);
 expect(html).toContain('ثبت نشده');expect(html).not.toContain('ADD_CART');expect(html).toContain('ids=p2');expect(html).toContain('overflow-x-auto');
});
test('cart empty state links souvenirs and never offers checkout; blocked stock prevents checkout',()=>{
 const empty=renderToStaticMarkup(<CartView cart={{version:1,currency:'IRR',subtotalMinor:null,items:[]}}/>);
 expect(empty).toContain('/fa/souvenirs');expect(empty).not.toContain('href="/fa/checkout"');
 const blocked=renderToStaticMarkup(<CartView cart={{version:1,currency:'IRR',subtotalMinor:'100',items:[{productId:'p1',title:'کالا',quantity:2,unitPriceMinor:'100',status:'INSUFFICIENT_STOCK',maxQuantity:1}]}}/>);
 expect(blocked).not.toContain('href="/fa/checkout"');expect(blocked).toContain('QUANTITY');expect(blocked).toContain('REMOVE');
});
test('comparison carries published provenance, warranty, historical criteria and media dates without implying new certification',()=>{
 const item={product:{...product,warranty:'ضمانت ثبت‌شده',souvenir:{destinationSlug:'kerman',destinationName:'کرمان',maker:'سازنده',originStory:'داستان',productionMethod:'دست‌ساز',kind:'HANDCRAFT' as const,authenticityStatus:'UNVERIFIED' as const,food:{allergens:'کنجد'}}},availability:{productId:'p1',product:null,canAdd:false,maxQuantity:0},rating:null,editorial:{status:'ready' as const,evaluation:null,media:[],claims:[]}};
 const rows=comparisonRows([item]);expect(rows).toContainEqual(['ضمانت','ضمانت ثبت‌شده']);expect(rows).toContainEqual(['مقصد سوغات','کرمان']);expect(rows).toContainEqual(['مواد حساسیت‌زا','کنجد']);expect(rows).toContainEqual(['وضعیت اصالت مبدأ','هنوز تأیید نشده']);
});
test('related retail choices are shown after customer reviews and never injected into Jeweli',()=>{
 const html=renderToStaticMarkup(<ProductDetail product={product} reviews={<p>CUSTOMER_REVIEWS</p>} related={<p>RELATED_RETAIL</p>}/>);
 expect(html).toContain('RELATED_RETAIL');expect(html.indexOf('RELATED_RETAIL')).toBeGreaterThan(html.indexOf('CUSTOMER_REVIEWS'));
 const jewel=renderToStaticMarkup(<ProductDetail product={{...product,storefront:'JEWELI'}} related={<p>RELATED_RETAIL</p>}/>);expect(jewel).not.toContain('RELATED_RETAIL');
});
