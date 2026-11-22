import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {HomeTours} from './home-tours';
test('approved illustrated gateway preserves category journeys without duplicate copy or navigation',()=>{
 const html=renderToStaticMarkup(<HomeTours content={[]}/>);
 expect(html).toContain('aria-label="کشف دسته‌های تور"');
 for(const category of ['nature','domestic','international','festival-event'])expect(html).toContain('href="/fa/tours?category='+category+'#tour-programs"');
 expect(html).toContain('href="/fa/tours"');
 expect(html).not.toContain('مشاهده همه برنامه‌ها');
 expect(html).not.toContain('سفر گاهی با یک هم‌مسیر');
 expect(html).toContain('tours-slide-01-frozen.png');
 expect(html).not.toContain('editorial-desert.webp');
 expect(html).not.toContain('برنامه‌های پیش‌رو پس از تأیید');
});
