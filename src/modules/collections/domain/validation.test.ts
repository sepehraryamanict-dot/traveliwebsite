import {expect,test} from 'vitest';
import {parseCollectionInput} from './validation';
test('validates bounded unique ordered members while allowing empty drafts',()=>{
 expect(parseCollectionInput({slug:'test',title:' title ',description:'story',productIds:['b','a']})).toEqual({slug:'test',title:'title',description:'story',productIds:['b','a']});
 expect(parseCollectionInput({slug:'test',title:'title',description:'',productIds:[]}).productIds).toEqual([]);
 for(const patch of [{slug:'../x'},{title:' '},{description:'x'.repeat(5001)},{productIds:['a','a']},{productIds:Array.from({length:101},(_,i)=>''+i)}]) expect(()=>parseCollectionInput({slug:'test',title:'title',description:'',productIds:[],...patch})).toThrow();
});
