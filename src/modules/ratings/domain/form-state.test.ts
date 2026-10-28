import {expect,test} from 'vitest';
import {reviewFields,reviewFailure} from './form-state';
test('form adapter accepts only one score and optional plain text, with explicit blank clearing',()=>{
 const data=new FormData();data.set('score','4');data.set('body','  متن تجربه  ');
 expect(reviewFields(data)).toEqual({score:4,body:'متن تجربه'});
 data.set('body','');expect(reviewFields(data)).toEqual({score:4,body:null});
 data.append('score','5');expect(()=>reviewFields(data)).toThrow();
 data.delete('score');data.set('score','5');data.set('userId','someone');expect(()=>reviewFields(data)).toThrow();
});
test('review errors keep only bounded form text and report conflicts without exposing internal messages',()=>{
 const data=new FormData();data.set('score','2');data.set('body','متن محفوظ');
 expect(reviewFailure(new Error('CONFLICT'),data,3)).toMatchObject({status:'error',code:'CONFLICT',submittedVersion:3,values:{score:'2',body:'متن محفوظ'}});
 const failure=reviewFailure(new Error('PRIVATE_DATABASE_ERROR'),data,3);
 expect(failure.code).toBe('UNKNOWN');expect(JSON.stringify(failure)).not.toContain('PRIVATE_DATABASE_ERROR');
});
