import {expect,test} from 'vitest';
import type {PublicProduct} from '../../modules/products/domain/types';
import {equipmentProductMedia,equipmentSummarySpecs} from './equipment-product-media';
const product:PublicProduct={id:'p',storefront:'TRAVEL_SHOP',sku:'P',categoryId:'c',categorySlug:'backpacks',categoryName:'کوله',slug:'p',title:'کوله سفر',body:'شرح',currency:'IRR',seedOnly:false,mediaUrl:'/api/catalog/p/media',specifications:[{key:'وزن',value:'۲ کیلوگرم'},{key:'حجم',value:'۴۵ لیتر'}],publishedAt:new Date()};
test('real product retains actual catalog image and has no invented macro imagery',()=>{
 const media=equipmentProductMedia(product);
 expect(media.main?.src).toBe('/api/catalog/p/media');expect(media.details).toHaveLength(0);expect(media.illustrative).toBe(false);
 expect(equipmentSummarySpecs(product)).toEqual(product.specifications);
});
test('seed illustration follows product category and missing data stays missing',()=>{
 const media=equipmentProductMedia({...product,seedOnly:true,categorySlug:'tents',title:'نمونه چادر سفر'});
 expect(media.main?.src).toContain('technical-tent');expect(media.details).toHaveLength(4);expect(media.illustrative).toBe(true);
 expect(equipmentSummarySpecs({...product,specifications:[]})).toEqual([]);
 expect(equipmentProductMedia({...product,mediaUrl:undefined}).main).toBeNull();
});
