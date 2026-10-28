import {expect,test} from 'vitest';
import {collectionFormError,readCollectionForm} from './form-state';
import {parseCollectionInput} from '../domain/validation';
test('preserves ordered duplicate IDs for validation instead of silently correcting submissions',()=>{
 const data=new FormData();for(const [key,value] of [['slug','test'],['title','Title'],['description','Story'],['productIds','b'],['productIds','a'],['productIds','b']])data.append(key,value);
 expect(readCollectionForm(data)).toMatchObject({productIds:['b','a','b']});
 expect(()=>parseCollectionInput(readCollectionForm(data))).toThrow();
 expect(collectionFormError(new Error('CONFLICT'),data)).toMatchObject({status:'error',code:'CONFLICT',values:{title:'Title',productIds:'["b","a","b"]'}});
});
test('never serializes internal database diagnostics to the browser',()=>{
 expect(collectionFormError(new Error('internal database diagnostic'),new FormData())).toMatchObject({status:'error',code:'FAILED'});
});
