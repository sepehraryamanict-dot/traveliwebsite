# گزارش تحویل امکانات گالری عکاسی تراولی

تاریخ ۲۰۲۶/۱۲/۰۱ — Task TRV-PHOTO-GALLERY-IMPLEMENTATION

## A Executive Summary
هر ۹ سند عکاسی خوانده شد و Audit پیش از تغییر انجام گرفت. طراحی فعلی Hero و منتخب‌ها، لوگو، فونت، ناوبری و تغییرات قبلی حفظ شدند. امکانات مستقل شامل کارت مشترک، پیش‌نمایش مجاز در Lightbox، حذف مستقل فیلترها، شمارش نتیجه، مسیرهای اختصاصی مجموعه، جزئیات عکس بدون پیشنهاد فروش، حالت بارگذاری/خطا/Not Found و ورودی اطلس پیاده و بررسی شدند.
با تأیید مالک، طرح Schema و SQL افزایشی صرفاً برای بررسی آماده شد. schema.prisma و prisma/migrations تغییر نکردند؛ SQL پیشنهادی اجرا نشد. هیچ commit، push یا انتشار انجام نشد.

## B Page Completion
| بخش | وضعیت | توضیح |
|---|---|---|
| Gallery Hero | موجود و حفظ‌شده | طراحی تأییدشده قبلی؛ تصاویر مفهومی هستند، جایگزین آثار واقعی نیستند |
| Featured Collections | بخشی موجود | Hero قبلی و مسیرهای واقعی Public/VIP/Exclusive؛ مجموعه‌های مدیریت‌شده از CMS هنوز کامل نیستند |
| Featured Photography | ناقص | منتخب‌های بصری قبلی حفظ شدند؛ featured واقعی و ترتیب مدیریت‌شده در مدل فعلی وجود ندارد |
| Categories | فیلتر فعلی عملیاتی | ۱۹ دستهٔ کاری فعلی؛ مدیریت پویا منتظر تصویب Schema و اجرای بعدی |
| Destinations | مسدود | رابطهٔ واقعی GalleryItem و Destination وجود ندارد؛ مقصد یا عکس مرتبط ساخته نشد |
| Visual Atlas Preview | ورودی پیاده‌شده | /fa/visual-atlas وضعیت غیر‌فعال نمایش عکس روی نقشه را اعلام و به نقشهٔ مرکزی مقصدها متصل می‌شود؛ اطلس کامل نیست |
| Membership | معرفی پایه پیاده‌شده | پیوند به /fa/plans و تفکیک عضویت از مجوز/مالکیت؛ قوانین عضویت تغییر نکردند |
| Latest Photography | مسدود | publicationStatus/publishedAt وجود ندارند؛ ترتیب ساختگی اضافه نشد |
| Editorial Storytelling | مسدود | روابط واقعی عکس با Journey/Experience/Story در مدل موجود نیست؛ محتوای ساختگی اضافه نشد |
| Final CTA | پایه موجود | ورود به اطلس/مقصدها و مجموعه‌های واقعی؛ پرداخت یا دکمهٔ نمایشی اضافه نشد |

## C Components
استفادهٔ مجدد: GalleryHero، GallerySelections، GalleryToolbar، CSS گالری موجود، shared button/surface/focus styles، ناوبری و Footer، galleryItems، hasEntitlement، photoOfferReader، Download Gateway و قرارداد SEO موجود.
جدید: GalleryActiveFilters، GalleryPhotoCard، GalleryPreview، GalleryPhotoDetail، Loading/Error/NotFound در همان مسیر گالری، ورودی مستقل VisualAtlas.
کارت‌های قفل‌شده هیچ mediaUrl دریافت نمی‌کنند. کارتِ مجاز فقط پیش‌نمایش موجود را نمایش می‌دهد؛ اطلاعات کامل protectedBody به صفحهٔ جزئیات محدود شد. عملیات اصلی در موبایل به Hover وابسته نیست.

## D Files Changed
فهرست دقیق مسیرهای مطلق و SHA256 در changed-files.json کنار این گزارش قرار دارد. فقط فایل‌های همین مرحله فهرست شده‌اند. تغییرات قبلی و تغییرات هم‌زمانِ تجهیزات سفر متعلق به این تحویل نیستند. کپی قبل از تغییرِ فایل‌های مرتبط در output/photography-2026-12-01/before نگهداری شده است.

## E Routes
تغییریافته: /fa/gallery و /fa/gallery/[id].
جدید: /fa/gallery/public، /fa/gallery/vip، /fa/gallery/exclusive و /fa/visual-atlas.
قرارداد قبلی ?access=&category=&q= حفظ شد. صفحات مجموعه از همان renderer و همان مجوزهای سرور استفاده می‌کنند. صفحهٔ جزئیات بدون offer فقط برای رکورد بدون پیشنهاد فروش کار می‌کند؛ نمی‌توان از آن برای دور زدن offer منتشرنشده استفاده کرد.
برای مسیر ناموجود، Not Found و noindex بررسی شدند. Next.js طبق مستندات محلی در پاسخ streamed می‌تواند HTTP 200 همراه noindex برگرداند؛ آزمون این را به‌عنوان 404 غیر streamed فرض نمی‌کند.

## F Data Integration
فهرست از GalleryItem/Gallery واقعی در دیتابیس محلی و مجوز از سرویس مرکزی عضویت خوانده می‌شود. شمارش و فیلتر متن عمومی روی همین پاسخ انجام می‌شوند؛ protectedBody وارد جست‌وجو نمی‌شود. نرمال‌سازی ی/ک فارسی و عربی حفظ و به لایهٔ گالری منتقل شد.
داده‌های فعلی سه نمونهٔ محلی دارند؛ LocalMediaProvider یک SVG دارای برچسب local sample تحویل می‌دهد. تصاویر Hero و منتخب‌ها طبق پروندهٔ قبلی مولد و مفهومی‌اند. این‌ها آثار نهایی قابل فروش یا مقصد تأییدشده محسوب نمی‌شوند. قیمت و رابطهٔ مقصد/روایت/زمان انتشار اختراع نشد.

## G API Integration
استفاده از مسیر موجود /api/gallery/[id]/media برای پیش‌نمایش مجاز؛ /api/photos/licenses/[id]/download و جریان موجود خرید مجوز حفظ شدند. API جدید یا API موازی دانلود/پرداخت ایجاد نشد. سرویس سروری galleryItemWithoutOffer برای جزئیات بدون فروش اضافه شد و پیش از بازگرداندن body/media، همان hasEntitlement مرکزی را بررسی می‌کند.

## H Responsive Validation
در Edge/Chromium روی سرور رسمی 127.0.0.1:3000 بررسی شد: 390×1000، 768×1000، 1440×1000 و 1920×1000. آزمون قبلی موبایل نیز 390×844 را بررسی کرد. در این اندازه‌ها سرریز افقی مشاهده نشد. منو، اسکرول دسته‌ها، جست‌وجو، فیلترها و Lightbox بررسی شدند. تصاویر full-page پس از بارگذاری کامل عکس‌های lazy ثبت و تصاویر Desktop/Mobile بازبینی شدند. طراحی جدیدی جایگزین Hero و منتخب‌های موجود نشد.

## I Tests
| آزمون | اجرا | نتیجه |
|---|---|---|
| Lint سراسری | بله | ناموفق؛ سه خطای قبلی no-require-imports در output/imagegen/assemble-night-03.cjs |
| Lint محدودهٔ گالری | بله | موفق؛ نتیجهٔ نهایی در verification.json |
| Type Check | بله | موفق؛ next typegen و tsc --noEmit |
| Unit مرتبط | بله | ۳۰ آزمون، همه موفق |
| Unit کامل | بله | ۵۹۱ آزمون: ۵۸۹ موفق، ۲ شکست قبلی سوغات؛ suite کاملاً سبز نیست |
| Integration مرتبط | بله | ۱۷ آزمون در سه فایل، همه موفق؛ دیتابیس موقت ایزوله |
| Build | بله | موفق؛ خروجی جداگانه .local/e2e/gallery-audit-20261201/build با AUTH_SECRET ساختگی صرفاً داخل فرایند تست |
| Browser/E2E گالری | بله | هر ۱۰ آزمون موفق؛ سپس ۴ آزمون responsive برای تصاویر نهایی دوباره موفق |
| Core Web Vitals میدانی | خیر | هیچ ادعای اندازه‌گیری LCP/INP/CLS نشده است |
| WCAG 2.2 AA کامل | خیر | فقط کنترل‌های پایه، فوکوس، Tab/Escape، برچسب‌ها و رفتارهای تست‌شده تأیید شدند |

شکست‌های قبلی Unit: src/components/navigation/site-frame.test.ts سناریوی پوستهٔ سوغات، و src/components/products/catalog-hero.test.ts انتظار Hero قدیمی سوغات. هر دو قبل از تغییر گالری نیز ناموفق بودند؛ حذف یا تغییر داده نشدند. تعداد نهایی شامل آزمون‌های اضافه‌شدهٔ هم‌زمان در بخش تجهیزات سفر نیز هست.
اجرای نخست Integration در initdb بستهٔ node_modules متوقف شد. ابزار موجود و سالم runtime روی پوشهٔ تازه تأیید و سپس از طریق TRAVELI_TEST_POSTGRES_BIN برای تست استفاده شد. فقط ۵۴ Migration قبلی پروژه روی دیتابیس موقت تست اجرا شدند؛ هیچ Migration روی دیتابیس رسمی یا از SQL پیشنهادی اجرا نشد.
اجرای نخست Build به علت AUTH_SECRET نامعتبر در محیط shell متوقف شد. اجرای دوم با مقدار ساختگی تست موفق بود؛ تنظیمات دائمی یا کلید واقعی تغییر نکردند.

## J Security
در مرورگر واقعی، مهمان از /api/gallery/vip-sample/media و /api/gallery/exclusive-sample/media پاسخ 403 گرفت. کارت و جزئیات قفل‌شده URL تصویر را منتشر نکردند. آزمون سرویس، عدم افشای protectedBody/media به مهمان و عدم دور زدن offer منتشرنشده را تأیید کرد. آزمون‌های Integration مرتبطِ پیشنهاد و خرید مجوز نیز موفق شدند.
مسیر و منطق دریافت Original دست‌نخورده است. عضویت یا پرداخت به مالکیت جدید تبدیل نشد. مرجع دسترسی همچنان سرور است. برای فقدان انتشار تجاری و جزئیات محافظت‌شده، metadata ایندکس‌پذیری را تأیید نمی‌کند.
ماتریس کامل نقش‌های VIP/Exclusive در محیط واقعی، Storage تولیدی، واترمارک/Blur واقعی، پردازش فایل و CDN بررسی عملیاتی کامل نشده‌اند. آزمون‌های mock سرویس، جایگزین اثبات عملیاتی امنیت Storage نیستند.
بازبینی مستقل و فقط‌خواندنی کد ایراد مهم/بحرانی در محدودهٔ تغییرات پیدا نکرد. حالت مرزی بازیابی فوکوس پس از شکست تصویر اصلاح شد؛ تلهٔ فوکوس، Escape و بازگشت فوکوس در مرورگر موفق بودند.

## K Remaining Work
۱. بررسی و تصویب schema-review.md و proposed-migration.sql؛ سپس برنامهٔ مجاز آزمایش و اجرای Migration، backfill و cutover. این مرحله هنوز مجاز به اجرا نیست.
۲. دادهٔ واقعی آثار، چرخهٔ انتشار، دسته‌های پویا و اطلاعات/روابط Destination/Journey/Experience؛ سپس Latest/Featured/Stories و فیلترهای مقصد/برچسب/مرتب‌سازی/صفحه‌بندی.
۳. Shared Media pipeline و مشتقات مجاز Public/VIP/Exclusive؛ انتخاب عملیاتی Storage/CDN/scanner، بدون تغییر Domainها.
۴. اطلس واقعی با روابط و مختصات تأییدشده، همگام با همان فیلترهای گالری.
۵. اعمال طراحی بصری نهایی مالک، QA کامل دسترس‌پذیری و عملکرد، رفع شکست‌های سراسری موجود و پذیرش محصول.

## L Known Risks
GalleryItem فعلی وضعیت انتشار مستقل ندارد و خواندن فهرست نامحدود است؛ پس گالری کامل تولیدی اعلام نمی‌شود. GalleryItem و PhotoOffer چرخه‌های متفاوت دارند؛ در cutover نباید انتشار عکس از وضعیت فروش استنتاج شود. دسته‌های ثابت باید پس از تصویب طرح از دادهٔ مدیریت‌شده خوانده شوند. پیش‌نمایش فعلی نمونه است و جایگزین فایل اصلی تولیدی نمی‌شود.
تعارض Constitution §189 و استقلال عضویت/مالکیت، تعارض exactly-one/at-most-one مقصد اصلی، سیاست‌های مالی باز و ورودی‌های عملیاتی در audit-and-requirements.md ثبت شده‌اند. آن‌ها با فرض شخصی حل نشدند.
Working Tree از قبل و هم‌زمان تغییر می‌کند؛ کل git diff را نباید تغییرات این مرحله تلقی کرد. فهرست تحویل محدود به manifest است.

## M Git Information
Branch: codex/sync-local-2026-11-21
HEAD: ccbd1dfca5c73fc7dcfc857cceb4d4db5676d135
Working tree: Modified پیش از کار و در پایان. هیچ commit یا push ایجاد نشد. git diff برای prisma/schema.prisma و prisma/migrations خالی است.

## N Final Assessment
NOT READY برای کل Gallery طبق Definition of Done پرامپت؛ بخش‌های وابسته به مدل داده، رسانهٔ واقعی و طراحی نهایی هنوز کامل نیستند.
وضعیت امکانات مستقل این مرحله: TESTED — NEEDS REVIEW. این وضعیت به معنی ACCEPTED یا PRODUCTION READY نیست.

## مسیرهای دقیق فایل‌های این مرحله

- [src/app/fa/gallery/page.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/page.tsx>)
- [src/app/fa/gallery/[id]/page.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/[id]/page.tsx>)
- [src/app/fa/gallery/page.test.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/page.test.tsx>)
- [src/app/fa/gallery/error.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/error.tsx>)
- [src/app/fa/gallery/loading.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/loading.tsx>)
- [src/app/fa/gallery/not-found.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/not-found.tsx>)
- [src/app/fa/gallery/public/page.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/public/page.tsx>)
- [src/app/fa/gallery/vip/page.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/vip/page.tsx>)
- [src/app/fa/gallery/exclusive/page.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/gallery/exclusive/page.tsx>)
- [src/app/fa/visual-atlas/page.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/app/fa/visual-atlas/page.tsx>)
- [src/components/products/gallery-active-filters.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/components/products/gallery-active-filters.tsx>)
- [src/components/products/gallery-experience.module.css](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/components/products/gallery-experience.module.css>)
- [src/components/products/gallery-photo-card.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/components/products/gallery-photo-card.tsx>)
- [src/components/products/gallery-photo-detail.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/components/products/gallery-photo-detail.tsx>)
- [src/components/products/gallery-preview.tsx](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/components/products/gallery-preview.tsx>)
- [src/modules/gallery/discovery.ts](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/modules/gallery/discovery.ts>)
- [src/modules/gallery/discovery.test.ts](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/modules/gallery/discovery.test.ts>)
- [src/modules/gallery/service.ts](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/modules/gallery/service.ts>)
- [src/modules/gallery/service.test.ts](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/modules/gallery/service.test.ts>)
- [src/modules/commerce/application/photo-pages.test.ts](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/src/modules/commerce/application/photo-pages.test.ts>)
- [tests/e2e/gallery-foundation.spec.ts](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/tests/e2e/gallery-foundation.spec.ts>)
- [docs/superpowers/plans/2026-12-01-photography-gallery-foundation.md](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/docs/superpowers/plans/2026-12-01-photography-gallery-foundation.md>)
- [docs/implementation/photography-2026-12-01/audit-and-requirements.md](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/docs/implementation/photography-2026-12-01/audit-and-requirements.md>)
- [docs/implementation/photography-2026-12-01/schema-review.md](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/docs/implementation/photography-2026-12-01/schema-review.md>)
- [docs/implementation/photography-2026-12-01/proposed-schema.prisma](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/docs/implementation/photography-2026-12-01/proposed-schema.prisma>)
- [docs/implementation/photography-2026-12-01/proposed-migration.sql](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/docs/implementation/photography-2026-12-01/proposed-migration.sql>)

## تصاویر و شواهد

- [Desktop 1440](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/output/photography-2026-12-01/gallery-1440.png>)
- [Mobile 390](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/output/photography-2026-12-01/gallery-390.png>)
- [Tablet 768](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/output/photography-2026-12-01/gallery-768.png>)
- [Wide Desktop 1920](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/output/photography-2026-12-01/gallery-1920.png>)
- [Unit results](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/output/photography-2026-12-01/unit-results.json>)
- [Browser results](<C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/code-worktrees/traveli website/output/photography-2026-12-01/browser-results.json>)
