# کارت آب و نوشیدنی — ۷ دسامبر ۲۰۲۶

صفحه: http://127.0.0.1:3000/fa/travel-shop#equipment-hydration

## تغییر تأییدشده

همان روال کارت کوله و باد و باران به کارت آب و نوشیدنی اعمال شد: قاب یک‌پیکسلی با شعاع ۱۵ پیکسل، محوشدگی ابری سمت چپ، ماسک تمیز مو، نوشته‌های زنده با Vazirmatn و چپ‌چین نزدیک خط جداکننده. داخل قاب در نسخهٔ روز `#111A20`، متن سفید، دکمهٔ مشاهده فیروزه‌ای `#5EE6ED` و پیکان زرد مصوب `#D7F51B` است. ظاهر شب همان تم تیرهٔ تأییدشده را حفظ می‌کند. عرض صحنه برای حفظ محوشدگی، نمایش محصولات و فضای کافی برای سر بازتنظیم شد.

## تصویر

چهره از عکس مرجع کاربر اقتباس شد و نگاه به دوربین تغییر کرد. پوشاک، بدن، دست‌ها، فلاسک، لیوان، قمقمه، کیسهٔ آب و صحنهٔ کوهستانی حفظ شدند.

- مرجع هویت: `C:/sepehr/disigns/eli/traveli/photo_2026-12-02_21-49-07.jpg`
- ورودی ویرایش: `public/images/travel-shop/eli-hydration-card-approved-v1.webp`
- خروجی پروژه: `public/images/travel-shop/eli-hydration-card-approved-v2.webp`، ۲۱۷۲×۷۲۴، ۲۱۷۷۷۶ بایت.
- خروجی اصلی: `C:/Users/weedo/.codex/generated_images/01a208a3-cf1b-7123-bb01-f62a21022e9b/exec-973cc5ae-2f00-4846-907b-a7411314bde5.png`
- ابزار: Image Gen داخلی، حالت ویرایش دو تصویر مرجع. Sharp فقط برای تبدیل خروجی به WebP با کیفیت ۹۲ استفاده شد.
- ماسک مو نسخهٔ v2 علاوه بر پاک‌کردن رنگ زمینهٔ قبلی، لکه‌های جداافتاده از تودهٔ مو را با تشخیص اتصال حذف می‌کند. این اصلاح فقط برای کارت آب و نوشیدنی فعال است.

## پرامپت ویرایش

Use case: identity-preserve. Edit target: image 1, an existing ultra-wide TRAVELI hydration equipment card, 2172x724. Identity reference: image 2, the supplied adult woman Eli. Change ONLY the woman's face/head expression and eye direction in image 1: faithfully use the facial structure and recognizable identity from image 2 (eyes, brows, nose, lips, jaw), with a natural gentle smile and direct eye contact with the camera. Keep her turquoise curly hair from image 1, its placement and head silhouette as closely as possible. Keep the entire existing scene, outdoor lighting, framing, woman's body, outfit, seated pose, both hands pouring water from the stainless flask into the mug, turquoise bottle and hydration bladder, mountainous river, products, dark blue-charcoal surrounding matte, frame, and Persian text unchanged. Adapt the reference face to the natural daylight and camera perspective of image 1. Do not import the clothing, jewelry, raised arm or background of image 2. Keep adult appearance and natural skin texture. Do not zoom or rearrange anything. Deliver the complete same wide card, not a face closeup.

## وضعیت داده

گروه مستقل `hydration-essentials` حفظ شده است؛ فقط محصولات قمقمه، فلاسک و کیسهٔ آب را شامل می‌شود و به کل کمپینگ یا ورزش‌های آبی برنمی‌گردد. این دسته‌ها فعلاً محصول منتشرشده ندارند. هیچ داده‌ای در پایگاه داده اضافه یا تغییر داده نشد.

## تأیید اجرا

- `node scripts/check-equipment-card-crops.mjs`: پنج کارت در پنج عرض ۱۵۳۶، ۱۰۲۴، ۷۶۸، ۳۹۰ و ۳۲۰ پیکسل، هر دو تم؛ ۵۰ بررسی موفق، بدون خطای جاوااسکریپت یا اسکرول افقی و برش نوشته. نسخهٔ تصویری v2 و ماسک موی v2 کارت آب نیز تأیید شدند. گزارش: `equipment-card-crop-qa/results.json`.
- تصاویر دسکتاپ روز و شب و موبایل به‌صورت بصری بررسی شدند؛ تصویر نهایی روی زمینهٔ روشن پس از حذف لکه‌های منفصل مو نیز بازبینی شد.
- `node scripts/check-equipment-hydration-card.mjs`: لینک کارت و ورود با Enter، دستهٔ مستقل آب و نوشیدنی، امتیاز و ترتیب نمایش، حفظ تنظیمات و پاک‌کردن فیلترها موفق بودند. گزارش: `equipment-hydration-card-qa/results.json`؛ `pageErrors: []`، صفر محصول مرتبط از یک محصول کل فروشگاه.
- اجرای هم‌زمان بررسی کلی TypeScript و مرورگر کند شد و بررسی TypeScript متوقف شد؛ موفقیت آن برای این مرحله گزارش نمی‌شود. بررسی‌های مرورگر پس از اجرای جداگانه کامل شدند.
- ESLint فایل‌های renderer، کارت، اسکریپت‌های ماسک و بررسی مرورگر با خروج موفق و بدون خطا تکمیل شد.
