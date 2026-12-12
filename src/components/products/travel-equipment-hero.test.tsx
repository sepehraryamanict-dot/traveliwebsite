import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('../home/home-theme',()=>({useHomeDark:()=>false,toggleTheme:vi.fn()}));
import {TravelEquipmentHero} from './travel-equipment-hero';
import {TravelThemeToggle} from './travel-theme-toggle';

test('equipment hero has real category routes and catalog and guide actions',()=>{
 const html=renderToStaticMarkup(<TravelEquipmentHero categories={[{id:'travel-hiking',slug:'hiking',name:'کوهنوردی و پیمایش'}]}/>);
 expect(html).toContain('تجهیزات سفر');
 expect(html).toContain('href="/fa/travel-shop?category=hiking#store-catalog"');
 expect(html).toContain('href="#store-catalog"');
 expect(html).toContain('href="#store-guide"');
 expect(html).toContain('eli-mountain-hero-v1.png');
 expect(html).not.toContain('1000D');
});
test('theme toggle exposes the current mode and next action to assistive technology',()=>{
 const html=renderToStaticMarkup(<TravelThemeToggle/>);
 expect(html).toContain('aria-pressed="false"');
 expect(html).toContain('فعال کردن حالت شب');
});
test('photographic hero keeps accessible actions separate from the original image',()=>{
 const html=renderToStaticMarkup(<TravelEquipmentHero categories={[]}/>);
 expect(html).toContain('equipment-photo-stage');
 expect(html).toContain('equipment-photo-actions');
 expect(html).toContain('الی');
 expect(html).not.toContain('مشخصات نمایشی');
 expect(html).not.toContain('equipment-specifications');
});
