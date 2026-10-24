import {expect,test} from 'vitest';
import {readDestinationForm,destinationFormError} from './form-state';
const form=()=>{const f=new FormData();for(const[k,v]of Object.entries({title:'QA',slug:'qa',kind:'CITY',primaryPlaceId:'ir-shiraz',locationMode:'HIDDEN',exactLatitude:'12.34567',exactLongitude:'76.54321',nearbyCityIds:'[]',categories:'NATURAL',bestMonths:'3,4',body:'QA'}))f.set(k,v);return f;};
test('admin form parses fields but refuses duplicate scalar and unpaired coordinates',()=>{
 expect(readDestinationForm(form())).toMatchObject({categories:['NATURAL'],bestMonths:[3,4],exactPoint:{latitude:12.34567,longitude:76.54321}});
 const duplicate=form();duplicate.append('title','other');expect(()=>readDestinationForm(duplicate)).toThrow();const missing=form();missing.delete('exactLongitude');expect(()=>readDestinationForm(missing)).toThrow();
});
test('admin error preserves draft inputs and returns safe codes without DB messages',()=>{
 expect(destinationFormError(new Error('CONFLICT'),form())).toMatchObject({status:'error',code:'CONFLICT',values:{title:'QA',body:'QA'}});
 expect(JSON.stringify(destinationFormError(new Error('secret database host'),form()))).not.toContain('secret database host');
});
