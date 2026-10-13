import {expect,test} from 'vitest';
import {narrativeInput,narrativeEditInput} from './validation';
import {narrativeTransition,narrativeStates} from './workflow';
import {narrativePath} from './types';
const journey={kind:'JOURNEY',locale:'fa',slug:'desert-story',title:'روایت',body:'متن روایت',journeyIds:[],links:[]};
test('narrative identity and required parent shape are validated without accepting arbitrary routes',()=>{
 expect(narrativeInput.parse(journey)).toEqual(journey);
 expect(narrativeInput.parse({...journey,kind:'EXPERIENCE',journeyIds:['parent']})).toMatchObject({kind:'EXPERIENCE',journeyIds:['parent']});
 for(const patch of [{kind:'news'},{locale:'en'},{slug:'../private'},{slug:'x?draft=1'},{title:' '},{body:' '},{journeyIds:['parent']},{kind:'EXPERIENCE',journeyIds:[]}])expect(narrativeInput.safeParse({...journey,...patch}).success).toBe(false);
});
test('ordered related identities are bounded unique and typed; edits cannot supply a new kind',()=>{
 for(const patch of [{kind:'EXPERIENCE',journeyIds:['x','x']},{kind:'EXPERIENCE',journeyIds:Array.from({length:21},(_,i)=>String(i))},{links:[{kind:'gallery',id:'x'},{kind:'gallery',id:'x'}]},{links:[{kind:'url',id:'https://example.test'}]},{links:Array.from({length:41},(_,i)=>({kind:'news',id:String(i)}))},{coverMediaId:''}])expect(narrativeInput.safeParse({...journey,...patch}).success).toBe(false);
 expect(narrativeInput.parse({...journey,links:[{kind:'gallery',id:'x'},{kind:'product',id:'x'}]}).links).toHaveLength(2);
 expect(narrativeEditInput.parse({...journey,kind:'EXPERIENCE'})).not.toHaveProperty('kind');
});
test('narrative workflow includes media and SEO review and cannot skip review or accept member roles',()=>{
 let state:typeof narrativeStates[number]=narrativeStates[0];
 for(const next of narrativeStates.slice(1))state=narrativeTransition(state,next,['Admin']);
 expect(state).toBe('Archived');expect(narrativeTransition(state,'Draft',['Super Admin'])).toBe('Draft');
 for(const state of ['Internal Review','Media Review','SEO Review'] as const)expect(narrativeTransition(state,'Draft',['Admin'])).toBe('Draft');
 expect(()=>narrativeTransition('Draft','Published',['Admin'])).toThrow('INVALID_TRANSITION');
 expect(()=>narrativeTransition('Draft','Internal Review',['Public'])).toThrow('FORBIDDEN');
 expect(()=>narrativeTransition('Published','Draft',['Admin'])).toThrow('INVALID_TRANSITION');
 expect(()=>narrativeTransition('invalid' as never,'Published',['Admin'])).toThrow('INVALID_TRANSITION');
});
test('canonical paths are derived only from known kinds and safe slugs',()=>{
 expect(narrativePath('JOURNEY','desert-story')).toBe('/fa/journeys/desert-story');
 expect(narrativePath('EXPERIENCE','desert-story')).toBe('/fa/experiences/desert-story');
 expect(narrativePath('news','x')).toBeNull();expect(narrativePath('JOURNEY','../x')).toBeNull();
});
