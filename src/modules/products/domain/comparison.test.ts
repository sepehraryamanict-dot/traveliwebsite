import {expect,test} from 'vitest';
import {parseComparisonIds,assertComparable} from './comparison';
test('comparison selection is shareable, unique and bounded before database access',()=>{
 expect(parseComparisonIds(undefined)).toEqual([]);
 expect(parseComparisonIds('one')).toEqual(['one']);
 expect(parseComparisonIds('one,two')).toEqual(['one','two']);
 expect(parseComparisonIds(['one','two','three','four'])).toHaveLength(4);
 for(const input of [['one','one'],['1','2','3','4','5'],'../private','x'.repeat(121),''])expect(()=>parseComparisonIds(input)).toThrow();
});
test('comparison is only2–4 unique products with the exact same retail category and storefront',()=>{
 const one={id:'one',storefront:'TRAVEL_SHOP',categoryId:'tents'},two={...one,id:'two'};
 expect(()=>assertComparable([one,two])).not.toThrow();
 for(const rows of [[one],[one,one],[one,{...two,categoryId:'bags'}],[one,{...two,storefront:'SOUVENIR_SHOP'}],[{...one,storefront:'JEWELI'},{...two,storefront:'JEWELI'}]])expect(()=>assertComparable(rows)).toThrow();
});
