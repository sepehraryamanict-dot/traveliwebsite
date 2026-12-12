import {expect,test} from 'vitest';
import {readNarrativeForm,narrativeFormError} from './form-state';
function data(){const form=new FormData();for(const [key,value] of Object.entries({kind:'EXPERIENCE',slug:'story',title:'متن تازه',body:'نوشتهٔ ذخیره‌نشده',coverMediaId:'cover',locale:'en',role:'Admin'}))form.set(key,value);form.append('journeyIds','parent');form.append('links','gallery:public');return form;}
test('narrative form parses ordered selectors and keeps locale/server identity authoritative',()=>{
 expect(readNarrativeForm(data())).toMatchObject({kind:'EXPERIENCE',locale:'fa',journeyIds:['parent'],links:[{kind:'gallery',id:'public'}],coverMediaId:'cover'});
 expect(readNarrativeForm(data())).not.toHaveProperty('role');const forged=data();forged.set('kind','JOURNEY');expect(readNarrativeForm(forged,'EXPERIENCE').kind).toBe('EXPERIENCE');
});
test('unknown kind malformed duplicate selectors and file values fail validation',()=>{
 for(const alter of [(form:FormData)=>form.set('kind','unknown'),(form:FormData)=>form.append('journeyIds','parent'),(form:FormData)=>form.set('links','https://example.test'),(form:FormData)=>form.set('links','galleryx'),(form:FormData)=>form.set('title',new File(['x'],'file'))]){const form=data();alter(form);expect(()=>readNarrativeForm(form)).toThrow();}
});
test('controlled errors retain every text/selector field without leaking internals',()=>{
 for(const [message,code] of [['CONFLICT','CONFLICT'],['DUPLICATE_NARRATIVE','DUPLICATE'],['UNPUBLISHED_PARENT','DEPENDENCY'],['INVALID_MEDIA','REFERENCE'],['FORBIDDEN','FORBIDDEN'],['PRIVATE_DATABASE_FAILURE','UNKNOWN']]){
  const state=narrativeFormError(new Error(message),data());expect(state.code).toBe(code);expect(state.values).toMatchObject({title:'متن تازه',body:'نوشتهٔ ذخیره‌نشده',journeyIds:['parent'],links:['gallery:public'],coverMediaId:'cover'});expect(JSON.stringify(state)).not.toContain('PRIVATE_DATABASE_FAILURE');expect(state.values).not.toHaveProperty('role');
 }
});
test('editorial form data roundtrips chapters and preserves malformed input on validation error',()=>{
 const form=data();const raw=JSON.stringify({collectionIds:['slow'],chapters:[{id:'start',title:'آغاز',body:'متن',photos:[]} ]});form.set('editorial',raw);
 expect(readNarrativeForm(form).editorial?.chapters?.[0].body).toBe('متن');
 expect(narrativeFormError(new Error('CONFLICT'),form).values?.editorial).toBe(raw);
 form.set('editorial','{broken');let error:unknown;try{readNarrativeForm(form);}catch(caught){error=caught;}
 expect(narrativeFormError(error,form)).toMatchObject({code:'VALIDATION',values:{editorial:'{broken'}});
});
