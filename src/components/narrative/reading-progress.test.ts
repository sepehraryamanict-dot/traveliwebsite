import {expect,it} from 'vitest';
import {parseReadingPosition} from './reading-progress';
it('resumes only valid positions for the same approved publication and safely ignores malformed storage',()=>{
 const raw=JSON.stringify({version:'v1',ratio:.45});expect(parseReadingPosition(raw,'v1')).toEqual({version:'v1',ratio:.45});
 for(const value of [null,'{bad',JSON.stringify({version:'old',ratio:.5}),JSON.stringify({version:'v1',ratio:5}),JSON.stringify({version:'v1',ratio:-.1}),JSON.stringify({version:'v1',ratio:'0.5'})])expect(parseReadingPosition(value,'v1')).toBeNull();
});
