# اجرای بصری سکشن سوغات هوم

نسخه 1.2.0 — 2026-11-14 — خاموشی کامل چراغ‌ها با مکث حداقل سه ثانیه

## منشأ و محدوده تصویب
مالک تصویر بازارچه سوغات با الی در پیش‌زمینه سلفی را تصویب کرد، سپس چیدمان آینه‌شده تصویر در چپ و متن در راست را با نمونه exec-c8b2611a-4eab-48a2-9e1d-4914fda5adb1.png تأیید کرد. پلک طبیعی، نور مستقل چراغ‌ها و تاب ملایم منگوله‌ها نیز صریحاً تصویب شدند.

مرجع بازارچه: دو عکس photo_2026-11-13_12-20-48.jpg و photo_2026-11-13_12-20-36.jpg؛ مرجع لباس/چهره الی: photo_2026-11-13_12-20-03.jpg، همگی در پوشه `C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   photos/website/سوغات/` متعلق به ورودی مالک. سبک دیورامای اقامتگاه از نمونه مصوب exec-c5453cd3-a538-4711-b928-27b8de462d7d.png اقتباس شد؛ معماری بازار عیناً بازسازی نشده است.

## دارایی‌ها و اجرای تصویر
- public/images/home/souvenir-bazaar-v1.webp: تبدیل WebP تصویر مصوب exec-bb3d3c87-93ee-4833-aee3-97738450333f.png؛ 1448×1086 با آلفا، 867262 بایت. تصویر اصلی مصوب و لباس/چهره آن مبنا باقی ماندند.
- public/images/home/souvenir-blink-v1.webp: تبدیل هم‌اندازه قاب چشم بسته exec-d426a91b-b835-43bb-9341-555a4a1e0155.png؛ با آلفا، 679574 بایت. فقط دو محدوده چشم با ماسک نرم روی قاب اصلی نمایش داده می‌شوند؛ تغییرات احتمالی مولد خارج از ماسک نمایش داده نمی‌شوند.
- مولد داخلی Imagegen استفاده شد؛ CLI/API جدا استفاده نشده است. نسخه‌های PNG اصلی در `C:/Users/weedo/.codex/generated_images/01a0ebbf-0ba4-79f3-8d6d-40062dbbae43/` حفظ شده‌اند. آینه‌سازی کل تصویر و لایه‌ها در CSS انجام می‌شود؛ نوشته‌ها و کنترل‌ها آینه نمی‌شوند.
- تصاویر با next/image، اندازه‌های responsive و بارگذاری تنبل بعد از هیرو ارائه می‌شوند. لایه تکراری منگوله از همان نشانی تصویر اصلی استفاده می‌کند و فایل دانلود مستقل ندارد.

پرامپت قاب پلک (ورودی: تصویر مصوب اصلی؛ transparent_background=true):

> PRECISE EDIT for a blink animation, identity-preserve. Edit the supplied image ONLY by gently closing BOTH of Eli's eyes in a natural relaxed blink (eyelids closed, eyelashes resting down). This will be composited as a very small masked overlay on the original for 140 milliseconds. CRITICAL: exact SAME landscape canvas dimensions/aspect ratio, exact SAME pixel alignment and geometry; do not zoom, crop, mirror, shift, change pose, change expression, skin tone, face shape, eyebrows, ornate red-gold face veil, braid, headscarf, clothing, background, products or lighting. Keep absolutely ALL pixels unchanged outside the eyelid/eye sockets. No extra makeup, no caricature, no painted eye outlines, no winking, no smile change. She remains the same REAL photographic woman. Eyes fully closed realistically, not just squinting and not two black bars. The entire original image composition should be returned intact with ONLY the eyes closed. Preserve true transparent background and all original cutout edges. No text or marks.

## حرکت و دسترسی
- چشم: چرخه 7.2 ثانیه؛ مجموع بسته‌شدن/بازشدن حدود 158 میلی‌ثانیه با حدود 94 میلی‌ثانیه نمایش کامل قاب بسته.
- چراغ: چهار چرخه 11.3،14.7،17.9 و13.1 ثانیه با فازهای مستقل و چند بازه کم‌نورشدن؛ هاله و تیرگی داخل چراغ هماهنگ‌اند. توالی‌ها نامنظم اما قطعی‌اند؛ مولد تصادفی یا فلاش سریع وجود ندارد.
- منگوله: ماسک موضعی از تصویر اصلی با گردش حدود منفی1.8 تا مثبت2.1 درجه در چرخه4.8 ثانیه رفت‌وبرگشت؛ کل بازارچه و شخص جابه‌جا نمی‌شوند.
- کنترل توقف/ادامه مشترک با aria-pressed، حداقل ارتفاع44px و فوکوس نمایان؛ خروج از دید حرکت را متوقف می‌کند. در reduced-motion همه حرکات خاموش و چشم باز است و کنترل موشن مخفی می‌شود.
- تصویر توضیح جایگزین دارد و لایه‌های تزئینی برای خوانشگر صفحه پنهان‌اند. عنوان، توضیح و CTA بخشی از تصویر نیستند؛ CTA به /fa/souvenirs می‌رود.

## شواهد آزمون
Chrome نصب‌شده، headless، شبیه‌سازی عرض‌های زیر؛ Safari و موبایل فیزیکی بررسی نشده‌اند.

| عرض | پیکسل متفاوت پلک | منگوله | چراغ‌ها |
|---|---:|---:|---:|
|320|162|375|641|
|390|258|627|1031|
|768|376|940|1545|
|1440|1484|4122|6035|

در هر مقایسه، سایر انیمیشن‌ها ثابت نگه داشته شدند؛ آستانه مجموع اختلاف RGB بیشتر از35. تصاویر پلک باز/بسته و کل سکشن ذخیره شدند. تغییر واقعی در زمان، توقف/ازسرگیری، خروج از دید، کاهش حرکت، فوکوس، جهت تصویر و چیدمان در هر چهار اندازه موفق بودند؛ خطای JavaScript یا overflow افقی مشاهده نشد. صفحه هوم و مقصد CTA پاسخ200 داشتند. در عرض390 پلک واقعی حین پخش نیز مشاهده خودکار شد.

آزمون اجرایی و شواهد محلی: `.local/verify-souvenir-motion.cjs`، `.local/souvenir-motion-verification.json`، `.local/souvenir-*-open.png`، `.local/souvenir-*-blink.png` و `.local/souvenir-section-*.png`. خروجی دسکتاپ و موبایل و قاب پلک بسته بصری بازبینی شدند. بازبین مستقل کد در محدوده این تغییرات یافته مسدودکننده گزارش نکرد.

فرمان‌های موفق:
- npx.cmd vitest run src/components/home/home-page.test.ts src/components/home/destination-editorial.test.tsx — شش آزمون موفق.
- npx.cmd tsc --noEmit — موفق.
- npx.cmd eslint src/components/home/home-souvenirs.tsx src/components/home/home-gear-scene.tsx src/components/home/traveli-home.tsx — موفق.

## Change Log
- 1.2.0: اجرای اولیه چراغ‌ها در نسخه1.0.0 فقط بخشی از شیشه را تیره می‌کرد و نور ثبت‌شده در تصویر اصلی باقی می‌ماند. قاب خاموش کامل souvenir-lamps-off-v2.webp جایگزین پوشش گرادیانی شد؛ تمام شیشه و هاله پیرامون هر چراغ با ماسک مستقل به حالت خاموش می‌روند. مدت ثابت خاموشی برای چهار چراغ4،5،5.75 و4.5 ثانیه است؛ دوره‌های مستقل16،20،23 و18 ثانیه با روشن/خاموش‌شدن تدریجی. سابقه زمان‌بندی اولیه بالا، شرح نسخه قدیمی است. گزارش و شواهد اصلاح: scene-motion-fixes.fa.md و .local/scene-fixes-verification.json. تصاویر، پلک، منگوله و سه کلید سوغات حفظ شدند.
- 1.1.0: سه میانبر مصوب مالک با کلاس مشترک دو سکشن قبلی اضافه شدند: صنایع دستی → /fa/souvenirs?category=handcraft#souvenir-catalog، سوغات → /fa/souvenirs#souvenir-catalog، منتخب الی → /fa/souvenirs#eli-picks. دسته handcraft از seed موجود گرفته شد. برای مقصد سوم بخش SouvenirEliPicks اضافه شد؛ حداکثر شش محصول با نشان معتبر ELI_CHOICE یا ELI_PREMIUM، عبور از publicProducts موجود برای کنترل ناشر الی، اعتبار زمانی و وابستگی ارزیابی، و visibleSupplyIds برای وضعیت عرضه عمومی. نامزدها در دسته‌های24تایی خوانده می‌شوند و پس از دسته نامعتبر ادامه می‌یابد؛ ردیف تکراری یا فاقد انتخاب معتبر نمایش داده نمی‌شود. عنوان یا نشان جدیدی اعطا نشده است. وضعیت خالی و خطای دسترسی داده از هم جدا هستند. چهار آزمون اختصاصی نبود حساب الی، فیلتر نشان/عرضه، ادامه پس از دسته منقضی و خطای داده، همراه شش آزمون هوم موفق شدند؛ TypeScript و ESLint موفق. آزمون Chrome در 320/390/768/1440 سه پیوند، حداقل ارتفاع48px، حاشیه rgb(43,206,198)، حالت فشرده rgb(244,159,200)، نبود overflow و خطایJS را بررسی کرد. تصاویر390/1440 بصری بازبینی شدند. شواهد: .local/verify-souvenir-shortcuts.cjs و .local/souvenir-shortcuts-*.png؛ نتیجه لینک‌ها در .local/souvenir-shortcuts-verification.json. سرور و دیتابیس موجود بدون reset/migration اجرا شدند.
- 1.0.0: اجرای تصویری و سه حرکت مصوب، اتصال در جای قبلی هوم، کنترل responsive/accessibility و ثبت شواهد؛ دیتابیس و سرور محلی با حفظ داده‌های موجود روشن شدند.
