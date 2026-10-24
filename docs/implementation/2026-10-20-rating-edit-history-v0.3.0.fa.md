# ویرایش نظر، تاریخچه و راه اندازی مجدد پیش نمایش

نسخه0.3.0 — 2026-10-20 — Partial Slice1B. این گزارش جایگزین وضعیت اجرایی گزارش0.2.0 است؛ آن گزارش و ممیزی اولیه سوابق تاریخی باقی می مانند. قابلیت کامل review/ranking یا آمادگی production اعلام نمی شود.

## محدوده و تغییرات

مبنا:001 نسخه لوکال،002 نظر مستقل هر خرید،004 انتشار فوری جدید و hide بعدی مدیر،011 ویرایش همان نظر/امتیاز بدون محدودیت زمانی با تاریخچه؛ فقط همین تصمیم ها مصوب هستند. پیش از اجرا schema، migration افزایشی، repository ratings، آزمون های DB/upgrade و اسناد پیگیری تحت تاثیر شناسایی شدند. اصل DOCX و مدل Product/Order بازنویسی نشدند.

- `ProductRatingRevision` افزایشی: snapshot فعلی در اولین ویرایش BASELINE و نسخه جدید EDIT؛ hide مدیریتی HIDE. تاریخچه قدیمی فرضی ساخته یا backfill نمی شود. قید یکتای rating/version و trigger جلوگیری از UPDATE/DELETE عادی وجود دارد. recorder صرفاً ثبت کننده snapshot است، نه ادعای نویسنده تاریخی.
- repository داخلی: کاربر فعال و مالک واقعی دوباره از DB بررسی می شوند؛ نسخه مورد انتظار و lockها مانع lost update هستند؛ تلاش ویرایش با rate limit مشترک DB و خارج از تراکنش تغییر حساب می شود. نبود محدودیت سن نظر به معنی نبود کنترل سوءاستفاده نیست.
- کاربر دیگر و مدیر غیرمالک حق ویرایش/تاریخچه خصوصی ندارند؛ hide فقط نقش جاری Admin/Super Admin. ویرایش visibility را تغییر نمی دهد، بنابراین HIDDEN و legacyNULL حفظ می شوند. پارامتر actorId باید از session سرور بیاید؛ این repository هنوز endpoint یا فرم عمومی نیست.
- تاریخچه خصوصی دارای صفحه بندی محدود و DTO whitelist است؛ شناسه recorder و دلیل خصوصی مدیر در آن نیست. audit با تغییرات اتمیک است و متن نظر در metadata ثبت نمی شود. score-only متن قبلی را حفظ می کند.
- ایراد واقعی زمان با آزمون تشخیص داده شد: Date خام Prisma از نوع timestamptz در session تهران به timestamp محلی تبدیل می شد. snapshot و default زمان ثبت صریحاً UTC شدند؛ انتظار آزمون تغییر نکرد. migration003 پس از تثبیت و تست deploy شد و دیگر نباید بازنویسی شود.

## مجوز عملیات و حفظ دیتابیس

شاهد مستقیم مالک: «بله؛ با حفظ داده های همان دیتابیس لوکال» در پاسخ به توقف موقت، رفع DLL lock، اجرای migration آزموده و اجرای مجدد. این مجوز شامل reset، seed، ایجاد DB جایگزین، GitHub یا production نیست.

cluster قبلی: `C:/Users/weedo/AppData/Local/Temp/traveli-test-db/run-eOjp4Z`؛ پورت53987، DB=traveli_test. ابتدا hash و count همه63 جدول کاربردی/222 ردیف و ستون های قدیمی ثبت شد؛ سپس فقط processهای شناسایی شده preview متوقف شدند. PG همان مسیر متوقف و cold-copy آن در `.local/preview-db-backup-20261020` تهیه شد. این backup حاوی داده است و مانند manifest در Git ignore است؛ restore آن در این نوبت آزمایش نشده است.

Prisma generate exit0؛ PG همان directory/port مجدداً اجرا و تطبیق قبل migration موفق شد. migration002/003 بدون seed اجرا شدند. تطبیق بعد migration نیز همان63 جدول/222 ردیف و hash تمام مقادیر ستون های قبلی را تایید کرد؛ ستون/جدول افزوده و متادیتای migration عمداً خارج از مقایسه داده قبلی هستند. هیچ داده کاربردی قبلی تغییر یا حذف نشد. Next مستقیم با همان DATABASE_URL اجرا شد؛ `scripts/start-preview.ps1`/`dev-local.ts` که cluster جدید می سازند اجرا نشدند.

شواهد محلی: `.local/preview-preservation-20261020.json`، `.local/rating-history-preview-migrate.log`، `.local/preview-preserved.stdout.log`؛ ابزار read-only تطبیق `scripts/verify-preview-preservation.mjs` است. backup را عمومی یا commit نکنید. برای restart بعدی نیز همین cluster باید استفاده شود؛ launcher قدیمی DB دیگری می سازد.

## نتیجه آزمون ها

| بررسی | نتیجه تازه | شاهد محلی |
| --- | --- | --- |
| RED schema/repository | نبود جدول و repository ثبت شد؛ خطای import معادل اثبات شکست همه قواعد کسب وکار نیست | rating-edit-history-red.log |
| RED timezone |1 شکست/6 موفق؛ اختلاف واقعی03:30 در sourceUpdatedAt | rating-edit-history-time-red.log |
| GREEN هدفمند |8/8 در2 فایل؛ مالکیت، نظر قدیمی، hidden، concurrent stale، داده حذف شده، pagination/immutability و throttle | rating-edit-history-time-green.log |
| واحد کامل |432/432 در125 فایل | rating-history-unit.log |
| integration کامل |137/137 در41 فایل | rating-history-integration.log |
| ارتقای populated DB قدیمی |1/1؛ حفظ ستون/زمان/NULL قدیمی، تاریخچه خالی و deploy مجدد بدون duplicate | rating-history-upgrade.log |
| generate/typecheck/lint | همگی exit0 | خروجی generate و rating-history-typecheck.log / rating-history-lint.log |
| HTTP پیش نمایش | GET /fa برابر200 در همان سرور پورت3000 | preview-preserved.stdout.log |

diff-check exit0 با هشدارهای CRLF موجود؛ build و E2E و کنترل بصری مرورگر این نوبت انجام نشده اند. HTTP200 به معنی آزمون بصری یا اثبات جریان فرم نیست. بازبینی مستقل کامل قابلیت همچنان باز است. SHA256 سند ورودی همان F4DC4CBE32BF44195B6F79EFB7D8E2C52466EF41D6B40455B296A21315ABAD72 باقی ماند.

## کارهای باز و تصمیم لازم

1. اتصال واقعی session/actions و فرم مالک/مدیر، سرویس ثبت اولیه با eligibility سفارش تحویل شده و کنترل تکرار/سوءاستفاده؛ هنوز پیاده نشده اند. FK و fixture آزمون، جای این eligibility نیستند.
2. export داده فعلی شامل ratings/history نیست؛ حذف حساب فعلی soft-delete/pseudonymize است و متن نظر/تاریخچه را پاک نمی کند. تاریخچه append-only فعلی نیز purge عادی را مسدود می کند. این نقص پیش از فعال سازی فرم/جمع آوری نظر باید رفع شود، نه مخفی بماند. هیچ فرم جدیدی در این مرحله فعال نشده است.
3. تصمیم باز مرتبط با TRV-RRR-AUD-007، نه یافته تکراری: پس از حذف حساب، متن و تاریخچه نظرات چه شود؟ پیشنهاد برای تایید مالک: پاک سازی متن نظر و تاریخچه متنی با مسیر کنترل شده حریم خصوصی؛ نگهداری فقط حداقل داده غیرمتنی لازم، با حذف مشارکت حساب حذف شده از خروجی عمومی. گزینه جایگزین: نگهداری محدود برای رسیدگی، با مدت و سطح دسترسی صریح. هیچ گزینه ای هنوز مصوب نیست؛ اجرای purge نیازمند migration جدید/استثنای کنترل شده و آزمون است، نه تغییر مخفی trigger یا ادعای انطباق قانونی.
4. summary/list/ranking باید فقط رکوردهای PUBLISHED و کاربران حذف نشده را لحاظ کند؛ legacyNULL بدون تصمیم منتشر نشود. خدمات بدون رزرو، نقش الی، رسانه، ادعاهای اعتماد، مقایسه و کالیبراسیون ranking در برنامه باقی هستند. Jeweli/Gallery به امتیازدهی عمومی اضافه نشده اند.

## Change Log

- 0.3.0 / 2026-10-20: اجرای backend مصوب011 و hide004، رفع timezone، آزمون های تازه، نگهداری و تطبیق داده در restart مجاز، ثبت gate حریم خصوصی و عدم تکمیل UI. هیچ commit/push/deploy یا تغییر production انجام نشد.
