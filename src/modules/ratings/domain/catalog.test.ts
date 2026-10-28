import {expect,test} from 'vitest';
import {selectRatedProducts} from './catalog';
const products=[{id:'a'},{id:'b'},{id:'c'},{id:'d'}];
const summaries={status:'ready' as const,byProductId:{a:{sum:'399',count:100,average:3.99},b:{sum:'4',count:1,average:4},c:{sum:'8',count:2,average:4},d:{sum:'0',count:0,average:null}}};
test('minimum score uses unrounded ratios and highest mean uses count then stable id ties',()=>{
 expect(selectRatedProducts(products,summaries,{sort:'rating',minRating:4,invalid:false}).products.map(x=>x.id)).toEqual(['c','b']);
 expect(selectRatedProducts(products,summaries,{sort:'rating-count',invalid:false}).products.map(x=>x.id)).toEqual(['a','c','b','d']);
 expect(selectRatedProducts(products,summaries,{sort:'default',invalid:false}).products).toEqual(products);
});
test('unavailable data preserves catalog with explicit warning rather than fabricating zero scores or an empty catalog',()=>{
 expect(selectRatedProducts(products,{status:'unavailable'},{sort:'rating',minRating:4,invalid:false})).toMatchObject({products,unavailable:true});
 expect(selectRatedProducts(products,summaries,{sort:'default',invalid:true}).products).toEqual([]);
});
