import {expect,it} from 'vitest';
import {filterLibraryEntries} from './library-index';
it('matches Persian and Arabic character variants and searches summaries without changing order',()=>{
 const entries=[{title:'سفر به کیش',summary:'قدم زدن کنار دریا',href:'/fa/journeys/kish'},{title:'کویر',summary:'شب در یزد',href:'/fa/journeys/desert'}];
 expect(filterLibraryEntries(entries,'كيش')).toEqual([entries[0]]);
 expect(filterLibraryEntries(entries,' يزد ')).toEqual([entries[1]]);
 expect(filterLibraryEntries(entries,'')).toEqual(entries);
 expect(filterLibraryEntries(entries,'ناموجود')).toEqual([]);
});
