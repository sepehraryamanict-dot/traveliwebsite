import {expect,test} from 'vitest';
import {parseRatingWrite,parseRatingQuery} from './validation';
test('accepts independent review text without accepting client publication or verification claims',()=>{
 expect(parseRatingWrite({score:4,expectedVersion:0,body:'  تجربه این خرید  '})).toEqual({score:4,expectedVersion:0,body:'تجربه این خرید'});
 expect(()=>parseRatingWrite({score:4,expectedVersion:0,body:'x'.repeat(4001)})).toThrow();
 expect(()=>parseRatingWrite({score:4,expectedVersion:0,body:' '})).toThrow();
 for(const claim of [{visibility:'PUBLISHED'},{verified:true},{userId:'someone-else'}])expect(()=>parseRatingWrite({score:4,expectedVersion:0,...claim})).toThrow();
});
test('strictly validates scores and versions without trusting ownership or order claims',()=>{
 expect(parseRatingWrite({score:5,expectedVersion:0})).toEqual({score:5,expectedVersion:0});
 for(const score of [0,6,1.5,'5',null])expect(()=>parseRatingWrite({score,expectedVersion:0})).toThrow();
 expect(()=>parseRatingWrite({score:4,expectedVersion:-1})).toThrow();expect(()=>parseRatingWrite({score:4,expectedVersion:0,orderId:'someone-else'})).toThrow();
 expect(parseRatingQuery({minRating:'4',sort:'rating'})).toEqual({minRating:4,sort:'rating',invalid:false});
 for(const input of [{minRating:['4','5']},{minRating:'4.5'},{sort:'popular'},{sort:['rating']},{minRating:'0'}])expect(parseRatingQuery(input).invalid).toBe(true);
});

test('explicit null clears review text while an omitted body remains omitted and NUL is rejected',()=>{
 expect(parseRatingWrite({score:4,expectedVersion:2,body:null})).toEqual({score:4,expectedVersion:2,body:null});
 expect(parseRatingWrite({score:4,expectedVersion:2})).not.toHaveProperty('body');
 expect(()=>parseRatingWrite({score:4,expectedVersion:2,body:'bad\u0000text'})).toThrow();
});
