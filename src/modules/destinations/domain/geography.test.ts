import {expect,test} from 'vitest';
import {parsePlace,validateHierarchy,parseLegacyBinding,parseCityPlaceIds} from './validation';
const country={id:'ir',kind:'COUNTRY' as const,countryId:'ir',parentId:null};
const region={id:'ir-fars',kind:'REGION' as const,countryId:'ir',parentId:'ir'};
const input={id:'ir-shiraz',slug:'shiraz-iran',kind:'CITY',countryId:'ir',parentId:'ir-fars',name:'شیراز',aliases:['Shiraz'],sourceReference:'Editorial QA fixture',expectedVersion:0};
test('place parser bounds identities and versions without guessing country',()=>{
 expect(parsePlace(input)).toMatchObject({countryId:'ir',name:'شیراز',expectedVersion:0});
 for(const patch of [{countryId:undefined},{id:'../unsafe'},{expectedVersion:-1},{aliases:Array(21).fill('x')},{name:'bad\u0000name'}]) expect(()=>parsePlace({...input,...patch})).toThrow();
});
test('hierarchy permits optional region but refuses cross-country, cycles and CITY parent',()=>{
 expect(()=>validateHierarchy(parsePlace(input),region,country)).not.toThrow();
 expect(()=>validateHierarchy(parsePlace({...input,parentId:'ir'}),country,country)).not.toThrow();
 for(const parent of [{...region,countryId:'tr'},{...region,kind:'CITY' as const},{...region,id:'ir-shiraz'}]) expect(()=>validateHierarchy(parsePlace(input),parent,country)).toThrow('INVALID_HIERARCHY');
 expect(()=>validateHierarchy(parsePlace({...input,kind:'COUNTRY'}),region,country)).toThrow('INVALID_HIERARCHY');
});
test('bindings require one legacy identity and city lists reject duplicates',()=>{
 expect(parseLegacyBinding({originCityId:'legacy-city',placeId:'ir-shiraz',expectedVersion:0})).toMatchObject({originCityId:'legacy-city'});
 for(const patch of [{},{originCityId:'a',originProvinceId:'b'}]) expect(()=>parseLegacyBinding({placeId:'city',expectedVersion:0,...patch})).toThrow();
 expect(parseCityPlaceIds(undefined)).toEqual([]);
 expect(parseCityPlaceIds(['city-a','city-b'])).toEqual(['city-a','city-b']);
 expect(()=>parseCityPlaceIds(['city-a','city-a'])).toThrow();
 expect(()=>parseCityPlaceIds(Array.from({length:21},(_,i)=>`city-${i}`))).toThrow();
});
