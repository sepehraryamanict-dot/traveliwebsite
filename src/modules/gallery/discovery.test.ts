import {expect,test} from 'vitest';
import {parseGalleryQuery} from './discovery';
test.each(['public','vip','exclusive'] as const)('accepts only the explicit %s gallery filter',access=>{expect(parseGalleryQuery({access})).toEqual({access,invalid:false});});
test('missing filter means all, but unknown, empty or repeated filters fail closed',()=>{
 expect(parseGalleryQuery({})).toEqual({invalid:false});
 for(const access of ['','admin','PUBLIC',['public','vip']])expect(parseGalleryQuery({access})).toEqual({invalid:true});
});

test('accepts a topic category alongside a membership filter', () => {
  expect(parseGalleryQuery({access:'vip',category:'desert'})).toEqual({ access:'vip', category:'desert', invalid:false });
  expect(parseGalleryQuery({category:['desert','wildlife']})).toEqual({invalid:true});
  expect(parseGalleryQuery({category:'unknown'})).toEqual({invalid:true});
});
