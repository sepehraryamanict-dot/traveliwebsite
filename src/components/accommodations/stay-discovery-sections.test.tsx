import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {StayDiscoverySections,StayExperienceSections,StayQuestions} from './stay-discovery-sections';
import {readMapConfig} from '../../modules/destinations/map-config';
it('links destination and style discovery to supported directory filters',()=>{
 const html=renderToStaticMarkup(<StayDiscoverySections/>);
 expect(html).toContain('/fa/stays?destination=yazd#stays-catalog');
 expect(html).toContain('/fa/stays?type=BOUTIQUE_HOTEL#stays-catalog');
 expect(html).toContain('name="q"');
 expect(html).toContain('پس از تجربه');
});
it('does not invent Eli stays, nearby associations or map positions when collection is empty',()=>{
 const html=renderToStaticMarkup(<StayExperienceSections items={[]} mapConfig={readMapConfig({})}/>);
 expect(html).toContain('روایت مستند اقامت الی هنوز منتشر نشده');
 expect(html).toContain('هنوز اقامتگاهی با موقعیت منتشرشده');
 expect(html).toContain('نمایش نقشه تعاملی');
 expect(html).not.toContain('leaflet-container');
 expect(html).toContain('تصویر مفهومی');
});
it('renders accessible native FAQ disclosures with current booking capabilities',()=>{
 const html=renderToStaticMarkup(<StayQuestions/>);
 expect(html.match(/<summary>/g)).toHaveLength(5);
 expect(html).toContain('رزرو مستقیم، پرداخت و نمایش موجودی اتاق فعال نیست');
});
