import {expect,test} from 'vitest';
import {narrativeInput} from './validation';
import {narrativeMediaIds,narrativeSearchText} from './editorial';
const legacy={kind:'JOURNEY',locale:'fa',slug:'old-story',title:'روایت قدیمی',body:'مقدمه',journeyIds:[],links:[]};
const editorial={collectionIds:['places','slow'],author:{name:'راوی',bio:'درباره راوی'},travel:{destination:'یزد',startDate:'2026-01-01',endDate:'2026-01-03',duration:'سه روز'},chapters:[{id:'arrival',title:'رسیدن',body:'متن فصل اول',photos:[{mediaId:'photo-one',alt:'شرح عکس',caption:'یادداشت تصویر',credit:'عکاس'}]},{id:'return',title:'بازگشت',body:'متن فصل دوم',photos:[]}]};
test('keeps legacy snapshots unchanged and retains ordered optional editorial publication data',()=>{
 expect(narrativeInput.parse(legacy)).toEqual(legacy);
 const parsed=narrativeInput.parse({...legacy,editorial});expect(parsed.editorial).toEqual(editorial);
 expect(narrativeSearchText(parsed)).toContain('متن فصل دوم');expect(narrativeSearchText(parsed)).toContain('یزد');
 expect(narrativeMediaIds({...parsed,coverMediaId:'photo-one'})).toEqual(['photo-one']);
});
test('rejects duplicate chapter ids, unknown collections, invalid dates and missing photo descriptions',()=>{
 for(const patch of [{collectionIds:['unknown']},{collectionIds:['slow','slow']},{chapters:[editorial.chapters[0],editorial.chapters[0]]},{travel:{startDate:'2026-02-30'}},{travel:{startDate:'2026-02-03',endDate:'2026-01-01'}},{chapters:[{...editorial.chapters[0],id:'../unsafe'}]},{chapters:[{...editorial.chapters[0],photos:[{mediaId:'photo',alt:''}]}]}])expect(narrativeInput.safeParse({...legacy,editorial:{...editorial,...patch}}).success).toBe(false);
});
