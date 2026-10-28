import {expect,test} from 'vitest';
import {parseTourForm,tourFormError} from './form-state';
function form(){const d=new FormData();d.set('title','Tour');d.set('body','Body');d.set('schedules','[]');d.set('experienceIds','[]');return d;}
test('rejects duplicate scalar parameters',()=>{const d=form();d.append('title','Spoofed');expect(()=>parseTourForm(d)).toThrow();});
test('keeps malformed schedule input for correction',()=>{const d=form();d.set('schedules','not json');try{parseTourForm(d);throw Error('expected validation');}catch(e){expect(tourFormError(e,d)).toMatchObject({status:'error',values:{schedules:'not json'}});}});
test('parses a draft without inventing optional facts',()=>expect(parseTourForm(form())).toEqual({title:'Tour',body:'Body',tourDraft:{schemaVersion:1,experienceIds:[],schedules:[]}}));
