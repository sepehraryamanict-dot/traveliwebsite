import {expect,test} from 'vitest';
import {readStayForm} from '../../accommodations/application/form-state';
import {readProductForm} from '../../products/application/form-state';
import {readNarrativeForm} from '../../narrative/application/form-state';
import {parseTourForm} from '../../tours/application/form-state';
const form=(values:Record<string,string>)=>{const data=new FormData();for(const [k,v]of Object.entries(values))data.set(k,v);data.set('destinationPlaceIds','["ir-shiraz"]');return data;};
test('all four editors preserve canonical city selections through real form parsing',()=>{
 expect(readStayForm(form({title:'QA',slug:'qa',type:'HOTEL'})).destinationPlaceIds).toEqual(['ir-shiraz']);
 expect(readNarrativeForm(form({kind:'JOURNEY',title:'QA',slug:'qa',body:'QA'})).destinationPlaceIds).toEqual(['ir-shiraz']);
 expect(parseTourForm(form({title:'QA',body:'QA'})).tourDraft.destinationPlaceIds).toEqual(['ir-shiraz']);
 expect(readProductForm(form({storefront:'SOUVENIR_SHOP',sku:'qa',categoryId:'souvenir-gifts',slug:'qa',title:'QA',body:'QA',destinationSlug:'legacy',destinationName:'Legacy',maker:'QA',originStory:'QA',productionMethod:'QA',souvenirKind:'REGIONAL_GIFT',authenticityStatus:'UNVERIFIED'}),'IRR','create').souvenir?.destinationPlaceIds).toEqual(['ir-shiraz']);
});
