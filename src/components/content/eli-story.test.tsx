import {renderToStaticMarkup} from 'react-dom/server';
import {expect,test} from 'vitest';
import {EliStory} from './eli-story';
import {eliDefaults,parseEliPage} from '../../modules/content/domain/eli-page';
test('poetic page hides unselected articles and respects hidden sections',()=>{
 const copy=structuredClone(eliDefaults);copy.sections.find(s=>s.id==='story')!.enabled=false;
 const html=renderToStaticMarkup(<EliStory copy={copy}/>);
 expect(html).toContain('هر مسیر، چیزی به من آموخته است');
 expect(html).not.toContain('id="eli-story"');expect(html).not.toContain('href="#eli-story"');
 expect(html).not.toContain('id="eli-selected"');expect(html).not.toContain('href="#eli-selected"');
 expect(html).toContain('/fa/social-responsibility#nature-cleanup');
});
test('legacy biography is escaped and explicitly curated links appear in configured order',()=>{
 const copy=parseEliPage('<script>private</script>').copy;
 copy.selected=[{title:'داستان منتخب',href:'/fa/journeys/a-real-story'}];
 copy.sections.reverse();
 const html=renderToStaticMarkup(<EliStory copy={copy}/>);
 expect(html).toContain('&lt;script&gt;private&lt;/script&gt;');expect(html).not.toContain('<script>private');
 expect(html).toContain('/fa/journeys/a-real-story');
 expect(html.indexOf('id="eli-closing"')).toBeLessThan(html.indexOf('id="eli-story"'));
});
test('renders all seven planned photo frames and replaces each guide with its uploaded image',()=>{
 const html=renderToStaticMarkup(<EliStory copy={eliDefaults}/>);
 expect(html.match(/data-photo-slot=/g)).toHaveLength(7);
 expect(html).not.toContain('eli-underwater-hero');expect(html).not.toContain('eli-traditional-tailoring');
 const copy=structuredClone(eliDefaults);copy.hero.secondaryImage='/images/about/scene.webp';copy.hero.secondaryAlt='لحظه واقعی سفر';
 const edited=renderToStaticMarkup(<EliStory copy={copy}/>);
 expect(edited).toContain('لحظه واقعی سفر');expect(edited).not.toContain('عکس 2');
});
