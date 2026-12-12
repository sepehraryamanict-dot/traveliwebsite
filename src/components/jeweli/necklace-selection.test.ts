import {describe,expect,it} from 'vitest';
import {initialNecklaceSelection,necklaceSamples,selectNecklacePreview} from './necklace-selection';

describe('Jeweli preview choices',()=>{
 it('keeps the necklace selected when the customer changes shirt color',()=>{
  const withNecklace=selectNecklacePreview(initialNecklaceSelection,{type:'necklace',id:'pearl'});
  expect(selectNecklacePreview(withNecklace,{type:'shirt',color:'white'})).toEqual({shirt:'white',necklaceId:'pearl'});
 });
 it('keeps the shirt color when choosing another sample or no necklace',()=>{
  const white={shirt:'white' as const,necklaceId:'turquoise'};
  expect(selectNecklacePreview(white,{type:'necklace',id:'sun'})).toEqual({shirt:'white',necklaceId:'sun'});
  expect(selectNecklacePreview(white,{type:'necklace',id:null})).toEqual({shirt:'white',necklaceId:null});
 });
 it('ignores unknown choices rather than switching to an unrelated sample',()=>{
  expect(selectNecklacePreview(initialNecklaceSelection,{type:'necklace',id:'missing'})).toEqual(initialNecklaceSelection);
  expect(selectNecklacePreview(initialNecklaceSelection,{type:'shirt',color:'red'})).toEqual(initialNecklaceSelection);
 });
 it('keeps demonstration samples out of purchase navigation',()=>{
  expect(necklaceSamples.length).toBeGreaterThanOrEqual(3);
  for(const item of necklaceSamples){expect(item.demo).toBe(true);expect(item).not.toHaveProperty('href');expect(item).not.toHaveProperty('price');expect(item).not.toHaveProperty('productId');}
 });
});
