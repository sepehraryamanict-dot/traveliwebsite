import {expect,test} from 'vitest';
import {changeDestinationSelection,destinationSearchOptions} from './search-selection';
const places=[
 {kind:'CITY',primaryPlaceId:'tehran',title:'تهران',href:'/fa/destinations/tehran',geography:{country:{id:'ir',name:'ایران'},region:{id:'tehran-region',name:'تهران'}}},
 {kind:'CITY',primaryPlaceId:'istanbul',title:'استانبول',href:'/fa/destinations/istanbul',geography:{country:{id:'tr',name:'ترکیه'},region:{id:'istanbul-region',name:'استانبول'}}},
] as const;
test('country and region changes clear stale dependent selections',()=>{
 expect(changeDestinationSelection({country:'ir',region:'tehran-region',city:'tehran'},'country','tr')).toEqual({country:'tr',region:'',city:''});
 expect(changeDestinationSelection({country:'ir',region:'tehran-region',city:'tehran'},'region','')).toEqual({country:'ir',region:'',city:''});
});
test('changing country exposes its own cities and the selected city has a direct detail journey',()=>{
 const options=destinationSearchOptions(places,{country:'tr',region:'',city:'istanbul'});
 expect(options.cities.map(c=>c.primaryPlaceId)).toEqual(['istanbul']);
 expect(options.regions.map(r=>r.id)).toEqual(['istanbul-region']);
 expect(options.selectedCity?.href).toBe('/fa/destinations/istanbul');
});
