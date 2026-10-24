import React from 'react';
import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ProductCard} from '../products/product-card';
import {SouvenirCatalog} from '../products/souvenir-catalog';
import type {PublicProduct} from '../../modules/products/domain/types';
function product(id:string):PublicProduct{return {id,storefront:'SOUVENIR_SHOP',sku:id,slug:id,categoryId:'craft',categorySlug:'craft',categoryName:'صنایع دستی',title:id,body:'معرفی',currency:'IRR',specifications:[],seedOnly:false,publishedAt:new Date(),souvenir:{destinationSlug:'shiraz',destinationName:'شیراز',maker:'سازنده',originStory:'داستان',productionMethod:'دستی',kind:'HANDCRAFT',authenticityStatus:'UNVERIFIED'}};}
test('catalog card shows a real mean/count without an invented unrated score',()=>{
 const html=renderToStaticMarkup(<ProductCard product={product('score-card')} rating={{sum:'9',count:2,average:4.5}}/>);
 expect(html).toContain('۴٫۵');expect(html).toContain('۲ ارزیابی');
});
test('souvenir rating selection combines with destination/category and keeps every form control together',()=>{
 const html=renderToStaticMarkup(<SouvenirCatalog products={[product('LOW_SCORE_ITEM'),product('HIGH_SCORE_ITEM')]} query={{category:'craft',destination:'shiraz',invalid:false}} ratingQuery={{minRating:4,sort:'rating',invalid:false}} ratings={{status:'ready',byProductId:{LOW_SCORE_ITEM:{count:100,sum:'399',average:3.99},HIGH_SCORE_ITEM:{count:1,sum:'5',average:5}}}}/>);
 expect(html).toContain('HIGH_SCORE_ITEM');expect(html).not.toContain('LOW_SCORE_ITEM');
 for(const field of ['category','destination','minRating','sort'])expect(html).toContain(`name="${field}"`);
});
