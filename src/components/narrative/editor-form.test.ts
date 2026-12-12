import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import type {NarrativeDocument} from '../../modules/narrative/domain/types';
vi.mock('../../app/fa/admin/narratives/actions',()=>({createNarrative:vi.fn(),editNarrative:vi.fn(),moveNarrative:vi.fn(),uploadNarrativeMedia:vi.fn()}));
import {NarrativeForm} from './editor-form';
test('reopened editor preserves stored relationship order including unavailable selections',()=>{
 const initial:NarrativeDocument={id:'child',kind:'EXPERIENCE',locale:'fa',slug:'child',title:'عنوان',body:'متن',journeyIds:['second','missing','first'],links:[{kind:'gallery',id:'second'},{kind:'news',id:'missing'},{kind:'gallery',id:'first'}],state:'Draft',version:1,publishedAt:null,publishedSlug:null};
 const choices={journeys:[{value:'first',label:'اول'},{value:'second',label:'دوم'}],links:[{value:'gallery:first',label:'اول'},{value:'gallery:second',label:'دوم'}],covers:[]};
 const html=renderToStaticMarkup(createElement(NarrativeForm,{initial,choices}));
 const selected=(name:string)=>[...html.match(new RegExp(`<select[^>]*name="${name}"[^>]*>([\\s\\S]*?)</select>`))![1].matchAll(/<option value="([^"]*)" selected=""/g)].map(match=>match[1]);
 expect(selected('journeyIds')).toEqual(initial.journeyIds);expect(selected('links')).toEqual(['gallery:second','news:missing','gallery:first']);
});
