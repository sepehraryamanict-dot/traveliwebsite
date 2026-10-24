import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HomeTours} from './home-tours';
test('all four tour category journeys are inside the image banner rather than below it',()=>{
 const html=renderToStaticMarkup(<HomeTours content={[]}/>);
 const banner=html.slice(html.indexOf('class="home-tours-banner"'),html.indexOf('<span>تصویر مفهومی</span>'));
 expect(banner).toContain('aria-label="کشف دسته‌های تور"');expect(banner).toContain('</nav>');
 for(const category of ['nature','domestic','international','festival-event'])expect(banner).toContain('href="/fa/tours?category='+category+'#tour-programs"');
});
