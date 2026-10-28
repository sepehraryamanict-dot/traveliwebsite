import {expect,test} from 'vitest';
import {parseDestination,validateDestinationPublication,releasedLocation,publicDestinationDefinition} from './destination';
const base={title:'شیراز',slug:'shiraz',kind:'CITY',primaryPlaceId:'ir-shiraz',introduction:'معرفی مستند شهر',body:'متن مستند مقصد',sourceDescription:'منبع رسمی',checkedDate:'2026-10-19',sourceEvidence:'private evidence',locationMode:'HIDDEN',exactPoint:{latitude:12.34567,longitude:76.54321}};
test('public definition never exposes hidden precision or private evidence',()=>{
 const value=parseDestination(base);expect(releasedLocation(value)).toEqual({mode:'HIDDEN'});
 const json=JSON.stringify(publicDestinationDefinition(value));for(const secret of ['12.34567','76.54321','private evidence','exactPoint'])expect(json).not.toContain(secret);
});
test('approximate release requires independent approved point and exact pairs are bounded',()=>{
 expect(()=>parseDestination({...base,locationMode:'APPROXIMATE'})).toThrow();
 const value=parseDestination({...base,locationMode:'APPROXIMATE',approximatePoint:{latitude:12,longitude:76}});
 expect(releasedLocation(value)).toEqual({mode:'APPROXIMATE',point:{latitude:12,longitude:76}});
 for(const point of [{latitude:91,longitude:76},{latitude:12},{latitude:12,longitude:Infinity}])expect(()=>parseDestination({...base,exactPoint:point})).toThrow();
});
test('publication requires source, real checked date and rights; draft can be incomplete',()=>{
 expect(()=>validateDestinationPublication(parseDestination(base))).not.toThrow();
 for(const field of ['introduction','body','sourceDescription','checkedDate'])expect(()=>validateDestinationPublication(parseDestination({...base,[field]:undefined}))).toThrow('INCOMPLETE_PUBLICATION');
 expect(()=>parseDestination({...base,checkedDate:'2026-02-31'})).toThrow();
 expect(()=>parseDestination({...base,bestMonths:[0]})).toThrow();
 expect(()=>parseDestination({...base,popularityEvidence:'',popular:true})).toThrow();
});
