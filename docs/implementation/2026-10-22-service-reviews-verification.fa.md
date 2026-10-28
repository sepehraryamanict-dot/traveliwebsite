# گزارش اجرای محلی نظرات خدمات

نسخه0.1.0 — 2026-10-22 — دامنه: ServiceReview، نه تایید کل پروژه یا سامانه ranking.

## نتیجه

نظرات اقامتگاه،تور و تجربه در نسخهٔ لوکال پیاده و به UI واقعی متصل شدند. برای هر کاربر/خدمت یک نظر قابل‌ویرایش با برچسب «تجربهٔ تأییدنشده» برقرار است. مدل و شرایط نظر خرید کالا مستقل مانده‌اند. migration افزایشی روی همان دیتابیس پیش‌نمایش اعمال شد؛ داده‌های قبلی حفظ شدند. سرور روی http://127.0.0.1:3000/fa فعال است.

مبنا: طرح مصوب0.1.1 و برنامهٔ پنج‌مرحله‌ای2026-10-21 در docs/superpowers؛ تصمیم‌های003/014/015 و تکمیل شاهد تایید015 در Decision Log0.1.9. تصمیم جدید محصول یا معماری خودسرانه تصویب نشده است. این گزارش جایگزین ممیزی جامع A–H یا استاندارد GOV-001 نیست.

## ماتریس پذیرش و شواهد

| شرط | شاهد واقعی | نتیجه |
|---|---|---|
| FK واقعی،دقیقاً یک هدف،نوع هدف،یکتایی و هویت ثابت | service-review-schema.test.ts؛ سه نوع با شناسهٔ متنی یکسان | Pass |
| upgrade بدون تغییر نظر خرید و تاریخچهٔ قبلی | service-review-migration.test.ts؛ دو deploy پیاپی روی دادهٔ موجود | 1/1 Pass |
| انتشار واقعی سه نوع،وابستگی تجربه به سفرنامه،عدم استفاده از draft | service-reviews و service-target-publication؛ fixture از سرویس‌های انتشار واقعی | Pass |
| رقابت ثبت،CAS،مالکیت و hide بدون بازنشر | service-reviews؛ تاریخچهٔ نسخه‌های1–4 و نقش تازه از DB | Pass |
| بودجهٔ مشترک کالا/خدمات | 10 نوشتن خدمات +10 ویرایش کالا؛ تلاش21 رد می‌شود | Pass |
| سازگاری اسلاگ تور قدیمی | legacy--slug ابتدا RED،سپس تطبیق با قرارداد reader تور | Pass |
| export/delete خصوصی،حفظ مالی و متن دیگران | service-review-privacy و privacyهای قدیمی | Pass |
| رقابت ثبت/ویرایش با حذف حساب | دو حالت create/edit؛ پس از حذف هیچ متن جاری/تاریخی مالک باقی نمی‌ماند | Pass |
| action واقعی و رد فرم جعلی/غیرمالک | service-review-actions،DB واقعی؛ فقط session/cache/navigation مرز آزمون هستند | Pass |
| فرم عمومی/مالک،history link،متن escaped،وضعیت unavailable | service-review-page و component service-reviews tests | Pass |
| جایگیری داخل main و حفظ فرم خرید | StayDetail/TourDetail slots؛ context پیش‌فرض خرید بدون تغییر | Pass |
| مرز JOURNEY/EXPERIENCE | NarrativeDetail فقط برای EXPERIENCE به بخش زنده متصل است | بررسی کد؛ قواعد هدف در integration |
| حفظ دادهٔ preview | manifest خصوصی64جدول/222ردیف،قبل/بعد migration و پس از HTTP | preserved:true |

فرمان‌های نهایی و لاگ‌های محلی:

| فرمان | خروجی مشاهده‌شده | شاهد در .local |
|---|---|---|
| npm test | 444/444،131فایل؛ exit0 | service-review-final-unit-rerun.log |
| npm run test:integration | 174/174،50فایل؛ exit0،94.87s | service-review-final-integration-complete.log |
| vitest با restore config و service-review-migration.test.ts | 1/1؛ exit0 | service-review-final-upgrade-rerun.log |
| npm run lint | exit0 | service-review-final-lint-rerun.log |
| npm run typecheck | typegen و tsc؛ exit0 | service-review-final-typecheck.log |
| npm run build | exit0؛ routeهای حساب/مدیر خدمات در خروجی | service-review-final-build.log |
| git diff --check | exit0؛ فقط هشدارهای تبدیل LF/CRLF موجود | خروجی فرمان |

آخرین اجرای integration یک آزمون تکمیلی edit/delete نسبت به اجرای173تایی افزوده است؛ هیچ منطق محصول برای آن تغییر نکرد و ادعای RED جدید برای این آزمون پوشش‌افزا نمی‌شود. لاگ‌ها و manifest داخل .local عمداً عمومی/commit نمی‌شوند.

## مسیرهای واقعی و smoke محلی

2026-10-22،GET با پاسخ200: /fa،/fa/travel-shop،/fa/souvenirs،/fa/stays،/fa/tours،/fa/experiences و /fa/tours/sample-desert-trip.

در تور نمونه متن «تجربهٔ تأییدنشده» و «ورود برای ثبت نظر و امتیاز» در HTML موجود است؛ پیام unavailable وجود ندارد. درخواست ناشناس /fa/account/service-reviews و /fa/admin/service-reviews با307 به /fa/login هدایت و صفحهٔ ورود200 شد. این تست HTTP/SSR است،نه ورود تعاملی یا کنترل بصری.

دیتابیس مالک اکنون اقامتگاه و تجربهٔ منتشرشده ندارد. جزئیات معتبر هر سه حوزه در دیتابیس موقت آزموده شد؛ برای اثبات بصری دو صفحهٔ خالی،محتوای ساختگی روی preview منتشر نشد. شمار ServiceReview در preview صفر است. ثبت/ویرایش/hide/delete آزمایشی فقط روی دیتابیس‌های موقت انجام شد.

سرور: همان PGDATA run-eOjp4Z روی53987،Next dev روی3000؛ مسیر دقیق و روش امن restart در docs/runbooks/browser-preview.md1.2.0. لاگ‌ها preview-20261022.stdout.log و stderr.log؛ آخرین stderr خالی بود. PID اولیهٔ launcher20864 و listener19752 ثبت شدند؛ برای restart آینده PID را دوباره بررسی کنید،عدد تاریخی را کورکورانه متوقف نکنید.

## حفظ داده و migration

پیش از اعمال: PG_VERSION18،cluster متوقف و پورت‌ها خالی بررسی شدند؛ همان cluster با pg_ctl بالا آمد. لاگ PG خارج PGDATA است. هشدار stale pid توسط pg_ctl مدیریت شد؛ هیچ فایل pid/WAL حذف نشد.

manifest تازه preview-preservation-service-20261022.json شامل64جدول/222ردیف موجود ثبت شد. verify قبل و بعد deploy و پس از smoke preserved:true بود. migration202610210001_service_reviews فقط جدول/قید/ایندکس/trigger جدید افزود؛ جداول تازه در شمار64 baseline نیستند. هیچ seed/reset/restore،نظر جعلی،booking جعلی،انتقال ProductRating یا تغییر GitHub/production انجام نشد.

آزمون upgrade نخست به timeout راه‌اندازی initdb برخورد کرد؛ تکرار همان آزمون پس از پایان بار سنگین1/1 موفق بود. timeout تضعیف نشد. یک آزمون واحد metadata ابتدا real-auth config را ناخواسته import کرد؛ mock در مرز بخش خدمات اصلاح شد و444 واحد موفق شدند. lint اولیه6 خطای JSX در try/catch داشت؛ catch داده از ساخت JSX جدا و lint موفق شد. این شکست‌ها حذف یا Pass تلقی نشده‌اند.

## فایل‌های این مرحله

- دیتابیس: prisma/schema.prisma؛ prisma/migrations/202610210001_service_reviews/migration.sql؛ vitest.restore.config.ts.
- ماژول ratings: domain/service-types.ts و review-links.ts؛ infrastructure/service-targets.ts،service-repository.ts،service-privacy.ts،write-budget.ts؛ infrastructure/repository.ts برای بودجهٔ مشترک؛ runtime.ts.
- privacy: src/modules/privacy/service.ts برای export/delete در همان تراکنش موجود.
- رابط: src/components/ratings/service-reviews.tsx،service-review-list.tsx،review-form.tsx؛ src/components/accommodations/stay-detail.tsx؛ src/components/tours/tour-detail.tsx؛ src/components/narrative/public.tsx.
- routeها: src/app/fa/account/service-reviews/actions.ts،page.tsx،[id]/page.tsx؛ src/app/fa/admin/service-reviews/page.tsx؛ src/app/fa/stays/[slug]/page.tsx؛ src/app/fa/tours/[slug]/page.tsx؛ account/page.tsx و admin/layout.tsx.
- آزمون‌ها: tests/integration/service-review-fixture.ts،service-public-fixture.ts،service-review-schema.test.ts،service-reviews.test.ts،service-target-publication.test.ts،service-review-privacy.test.ts،service-review-actions.test.ts،service-review-page.test.ts؛ tests/operations/service-review-migration.test.ts؛ src/components/ratings/service-reviews.test.tsx؛ اصلاح مرزهای src/components/narrative/public.test.ts و src/app/fa/stays/page.test.ts.
- اسناد: Decision Log0.1.9؛ برنامهٔ خدمات و ledger همان برنامه؛ runbook نظرات0.2.0 و browser-preview1.2.0؛ این گزارش.

تغییرات هدر/هوم/مقاصد/فروشگاه‌های قبلی در worktree کثیف متعلق به مالک حفظ شدند؛ این فهرست ادعای مالکیت کل git diff نیست. commit/merge/push انجام نشده است.

## موارد باز و مرز تحویل

1. Browser-session E2E و کنترل بصری: Unperformed؛ محدودیت قبلی دور زده نشد. SSR معادل بررسی چیدمان/کیبورد/موبایل نیست.
2. بازبینی مستقل: Open. بازخوانی نویسنده طبق محورهای هدف/FK،publication race،privacy،hidden/cache و مسیرهای فرم انجام شد؛ جایگزین امضای مستقل نیست.
3. تمرین rollback/restore و replay حذف پس از بازیابی backup: Unperformed. schema افزایشی به معنی اثبات restore نیست؛ migration/table را برای rollback حذف نکنید.
4. تصمیم‌های005–010،رتبه‌بندی کیفیت،الی/نشان‌ها،مقایسه،مدرک حضور واقعی و رزرو/پرداخت خدمات خارج این اجرای مصوب‌اند. هیچ وزن/آستانه یا Verified Booking فرضی فعال نشده است.
5. بدهی جزئی بازخوانی نویسنده: JSXهای فشرده و lookup انتشار فهرست خصوصی به‌ازای هر مورد (سقف50) فرصت بهبود نگهداشت/کارایی‌اند؛ مانع ثبت/ویرایش نیستند و در این مرحله گسترش داده نشدند.

نتیجه: قابلیت محلی قابل‌مشاهده و آزموده است؛ کل پروژه production-ready یا Frozen اعلام نمی‌شود. اقدام بعدی بدون تصمیم جدید: بررسی تعاملی مالک با حساب خود و انتشار محتوای واقعی تاییدشدهٔ اقامتگاه/تجربه؛ پیش از release،gateهای مرور مستقل و visual/restore باید بسته شوند.

## Change Log

- 0.1.0 / 2026-10-22: ثبت اجرای خدمات از مدل تا UI/privacy،شواهد آزمون و حفظ داده،راه‌اندازی همان preview،شکست‌های واقعی و gateهای باز؛ بدون تغییر وضعیت Freeze یا تصویب تصمیم جدید.
