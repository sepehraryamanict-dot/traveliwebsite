# زیرساخت نظر مستقل هر خرید و انتشار فوری

نسخه0.2.0 — 2026-10-20 — وضعیت Partial Slice1A؛ جریان کامل ثبت تا رابط کاربری هنوز تکمیل نشده است.

## تصمیم های مبنا و تغییرات

RRR-DEC-001 نسخه لوکال،002 نظر و امتیاز مستقل برای هر خرید تحویل شده و004 گزینه2 انتشار فوری و امکان پنهان سازی بعدی توسط مدیر، صریحاً تایید شده اند. سایر سیاست ها از این تایید استنتاج نشده اند.

فایل های تحت تاثیر پیش از پیاده سازی شناسایی شدند: schema و migration جدید، ratings/domain/types و validation و تست آن، تست واقعی قیود و fixture اختصاصی و تست upgrade، config تست عملیات و اسناد پیگیری. ProductRating یا Product/Order تکراری ساخته نشد؛ migration قبلی202610190004 تغییر نکرد.

- قید unique(userId,productId) به unique(qualifyingOrderId,productId) تبدیل شد؛ سفارش دوم همان شخص/محصول می تواند رکورد مستقل داشته باشد و تکرار همان خرید رد می شود. FKهای مالکیت سفارش و خط محصول حفظ شدند. ایندکس userId برای خواندن اطلاعات شخص و privacy جای پوشش ایندکس قبلی را حفظ می کند.
- ProductRating.body متن اختیاری و محدود به4000 نویسه در validator و CHECK دیتابیس است. ورودی فعلی بدون متن سازگار مانده؛ این انتخاب فنی اجباری بودن متن در رابط آینده را تعیین نمی کند. سمت کلاینت نمی تواند userId، verified یا visibility به payload اضافه کند.
- ProductRating.visibility برای رکورد جدید پیش فرض PUBLISHED است و HIDDEN نیز مقدار معتبر است. رکورد قدیمی بدون سابقه انتشار، NULL باقی می ماند؛ منتشرشده یا ردشده فرض نشده است.
- migration `202610200002_per_purchase_reviews` در تراکنش، ابتدا قید جدید را می سازد و سپس قید قبلی را برمی دارد؛ هیچ ردیف قدیمی UPDATE/DELETE نشده است. DEFAULT بعد از ADD COLUMN nullable تنظیم شده تا تاریخچه قبلی جعل نشود.
- این مرحله فقط storage و validation است: تغییر HIDDEN با SQL در تست، اثبات وجود workflow مدیر نیست. API ثبت، eligibility واقعی تحویل، RBAC hide، audit، aggregation، privacy و UI هنوز باید در ادامه ساخته و آزمایش شوند. FK و fixture تحویل، اثبات سرویس مجاز ثبت نظر نیستند.

## آزمون های واقعی

| آزمون | نتیجه و شاهد |
| --- | --- |
| RED اعتبارسنجی متن |1 شکست/1 موفق؛ body پذیرفته نمی شد؛ `.local/per-purchase-review-domain-red.log` |
| GREEN اعتبارسنجی |2/2؛ `.local/per-purchase-review-domain-green.log` |
| RED واقعی DB |2 شکست/2 موفق: خرید دوم به unique قدیمی برخورد کرد و visibility وجود نداشت؛ `.local/per-purchase-review-db-red-fixture-fixed.log` |
| GREEN قیود DB |4/4، مدت15.40ثانیه،21:44:10؛ `.local/per-purchase-review-db-green.log` |
| RED upgrade |1 شکست به علت ستون غایب پس از حفظ مقادیر قدیمی؛ `.local/per-purchase-review-upgrade-red.log` |
| GREEN upgrade |1/1،38.89ثانیه،21:45:16؛ تمام ستون های قبلی و timestamps برابر، وضعیت قدیمی NULL، خرید دوم مستقل، deploy مجدد بدون تکرار؛ `.local/per-purchase-review-upgrade-green.log` |
| کل unit |432/432 در125 فایل،51.05ثانیه،21:45:28؛ `.local/per-purchase-review-unit.log` |
| کل integration |129/129 در39 فایل،87.61ثانیه،21:46:48؛ `.local/per-purchase-review-all-db.log` |
| TypeScript و lint |هر دو exit0؛ `.local/per-purchase-review-types.log` و `per-purchase-review-lint.log` |
| diff whitespace |exit0؛ `.local/per-purchase-review-diff.log` |

خطاهای آماده سازی مخفی نشده اند: تلاش اول PostgreSQL محدود شد؛ تلاش بعد هنگام ساخت پوشه جدید به migration.sql غایب برخورد کرد؛ fixture اولیه carrier/tracking الزامی را نداشت. پس از اصلاح setup و fixture، RED واقعی بالا ثبت شد؛ هیچ constraint محصول برای عبور تست ضعیف نشد.

`npm run db:generate` با EPERM روی rename فایل `query_engine-windows.dll.node` شکست خورد؛ تکرار با دسترسی مجاز نیز همان قفل را نشان داد. پردازش های Node4712 و33404 همان DLL worktree را بار کرده بودند؛4712 فرزند launcher محلی35552 است. metadata و typeهای تولیدشده حاوی قید جدید بودند و queryهای واقعی Prisma و typecheck عبور کردند، اما اجرای کامل فرمان generate موفق اعلام نمی شود. برای بازتولید کاملاً تمیز، پنجره restart پردازش های همین پیش نمایش با حفظ دیتابیس باید هماهنگ شود؛ پردازش نامرتبط یا پیش نمایش کاربر به اجبار بسته نشد.

## مرز محیط و راه بازگشت

فقط PostgreSQL موقت و ایزوله تست migrate شد. migration روی دیتابیس پیش نمایش موجود، production یا دیتابیس مالک اجرا نشد. هیچ push/merge/deploy یا تغییر DOCX منبع انجام نشد. build و E2E/کنترل بصری و تست بازیابی backup جدید در این نوبت اجرا نشدند؛ تست upgrade جای restore را نمی گیرد. بازبینی مستقل کل قابلیت هنوز gate باز است.

rollback به کد قبلی باید ابتدا نوشتن نظر جدید را متوقف کند؛ بازگرداندن قید user/product پس از وجود چند خرید مستقل بدون تصمیم و بررسی duplicate مجاز نیست. حذف نظرات یا جمع کردن امتیازهای قدیمی راه rollback نیست. ستون های nullable و داده ها حفظ شوند و در خرابی عملیاتی از backup همان محیط و راهنمای تاییدشده استفاده شود؛ این گزارش اثبات بازیابی production نیست.

## گام بعد و تصمیم باز

قبل از ساخت edit endpoint و UI باید مالک تعیین کند آیا کاربر حق ویرایش نظر/امتیاز همان خرید را دارد و محدودیت زمانی آن چیست. داده قدیمی با visibility=NULL تا inventory و تصمیم صریح در خروجی عمومی جدید فعال نشود. سیاست نظر خدمات، منبع مالکیت فروشنده و اختیار الی نیز فقط در محدوده مربوط باید تایید شوند.

پس از پاسخ مرتبط، service ثبت روی سفارش واقعی، hide مدیریت با مجوز و audit، summary فقط PUBLISHED و کاربر فعال، privacy و سپس اتصال فرم و کارت ها تکمیل می شوند. این فایل، قابلیت کامل یا پروژه را DONE/Frozen/آماده production اعلام نمی کند.

## Change Log

- 0.2.0 / 2026-10-20: ثبت004 و پیاده سازی جزئی دیتابیس/اعتبارسنجی002 و004؛ قیود و حفظ داده با تست واقعی بررسی شد؛ قفل generate و باقی مانده ها صریح ثبت شدند.
