import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseDestination} from '../../modules/destinations/domain/destination';
vi.mock('react',async original=>({...await original<typeof import('react')>(),useActionState:()=>[{status:'error',values:{categories:'["PHOTOGRAPHY"]',shortTrip:'on'}},()=>{},false]}));
vi.mock('../../app/fa/admin/destinations/actions',()=>({createDestination:async()=>{},editDestination:async()=>{},moveDestination:async()=>{}}));
import {DestinationForm} from './destination-form';
test('failed submission retains category changes and cleared flags instead of reverting to saved values',()=>{
 const item={id:'qa',version:4,state:'Published',publishedAt:new Date(),definition:parseDestination({slug:'qa',title:'QA',kind:'CITY',primaryPlaceId:'city',categories:['NATURAL'],shortTrip:false,editorPick:true})};
 const html=renderToStaticMarkup(<DestinationForm item={item} places={[]}/>);
 const inputs=html.match(/<input\b[^>]*>/g)??[];
 expect(inputs.find(s=>s.includes('value="PHOTOGRAPHY"'))).toContain('checked=""');
 expect(inputs.find(s=>s.includes('value="NATURAL"'))).not.toContain('checked=""');
 expect(inputs.find(s=>s.includes('name="shortTrip"'))).toContain('checked=""');
 expect(inputs.find(s=>s.includes('name="editorPick"'))).not.toContain('checked=""');
});
