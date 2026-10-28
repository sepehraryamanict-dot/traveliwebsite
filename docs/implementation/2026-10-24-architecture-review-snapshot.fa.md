# راهنمای بررسی معماری نسخهٔ فعلی تراولی

نسخه0.1.0 — 2026-10-24 — Snapshot برای بررسی مالک؛ نه release تجاری یا Freeze.

## مبنا و دامنه

نسخهٔ فعلی لوکال روی شاخهٔ `codex/home-navigation-redesign` مبناست. مالک درخواست کرد پیش از اصلاح بدهی‌ها،کد کامل در GitHub برای بررسی معماری و احتمال افزودن صفحات قرار گیرد. هیچ رفع بدهی یا تصمیم محصول جدید در این مرحله انجام نمی‌شود.

تاریخچهٔ main مخزن مقصد و شاخهٔ لوکال ancestor مشترک نداشتند؛ انتشار این snapshot باید روی شاخهٔ جدا انجام شود،نه force-push یا merge ناخواسته با main. وجود این فایل به‌تنهایی شاهد موفقیت push نیست؛ SHA و لینک شاخه باید پس از تایید remote گزارش شوند.

## نقشهٔ کد موجود

| حوزه | محل بررسی |
|---|---|
| صفحات عمومی،حساب و پیشخوان | `src/app/fa/`؛ صفحهٔ هوم از layout و اجزای home خوانده شود |
| هوم،هدر،فوتر و پوسته‌های مستقل | `src/components/home/`،`src/components/navigation/`،stylesheetهای `src/app/` |
| فروشگاه سفر و سوغات،جوولی و کالکشن‌ها | `src/modules/products/`،`collections/` و اجزای متناظر |
| سبد،موجودی،سفارش کالا،پرداخت و عملیات | `src/modules/commerce/`،`orders/`،`payments/` |
| عکس‌ها،مجوز فایل و دسترسی عضویت | `src/modules/gallery/`،`membership/` و commerce |
| مقاصد و نقشه،روایت‌ها،تجربه‌ها،تور و اقامتگاه | `src/modules/destinations/`،`narrative/`،`tours/`،`accommodations/` |
| نظر خرید و نظر مستقل خدمات | `src/modules/ratings/`؛ فرم‌ها در `src/components/ratings/` |
| هویت،حساب،حریم خصوصی،اعلان و سلامت | `src/lib/auth/` و ماژول‌های identity/account/privacy/notifications/operations |
| مدل داده و تاریخچهٔ migration | `prisma/schema.prisma` و `prisma/migrations/` |
| آزمون‌ها و CI | آزمون‌های کنار کد،`tests/integration/`،`tests/operations/`،`tests/e2e/`،`.github/workflows/ci.yml` |

معماری موجود Modular Monolith با Next.js App Router،TypeScript،Prisma/PostgreSQL و تفکیک ماژول‌های دامنه/کاربرد/زیرساخت در حوزه‌های مربوط است. route و server action مرز ورودند؛ کنترل مالکیت/نقش و تراکنش نیز در سرویس/مخزن مربوط بررسی شود،نه صرفاً ظاهر صفحه.

## شواهد و محدودیت‌ها

- 2026-10-24: `npm test` موفق،444آزمون در131فایل. آزمون‌های کامل integration/build در این مرحله دوباره اجرا نشده‌اند؛ شواهد174integration و build مربوط به2026-10-22 در گزارش خدمات هستند.
- کنترل الگوهای پرخطر کلید/توکن روی1352فایل قابل‌نسخه‌بندی،موردی با آن الگوها نیافت؛ این بررسی محدود جای اسکن امنیتی جامع نیست.
- لوکال با همان دیتابیس قبلی راه افتاد؛ اثرانگشت64جدول/222ردیف baseline محفوظ و GET هوم،تور نمونه و مقاصد200 بود. این کپی دیتابیس نیست.
- فایل‌های خصوصی `.env`،دیتابیس/backup/logهای `.local/`،node_modules،خروجی .next و workspace موقت مهارت‌ها نباید push شوند. وابستگی‌ها از lockfile نصب شوند.
- راهنمای restart همان preview: [browser-preview](../runbooks/browser-preview.md). راه‌اندازی demo تازه با restart دیتابیس مالک یکی نیست.
- پرداخت/بازپرداخت واقعی،ایمیل و ذخیره‌سازی تولیدی و gateهای visual/مرور مستقل/restore همچنان موانع عرضه‌اند؛ ربطی به کامل‌بودن snapshot کد برای بررسی ندارند.

## نقاط شروع مرور

1. مسیرهای `src/app/fa/` را با صفحات مطلوب مالک مقایسه کنید؛ وجود route به‌تنهایی به معنی فعال‌بودن خرید/رزرو واقعی نیست.
2. مدل و رابطه‌های داده را در schema،سپس مسیر درخواست تا سرویس/مخزن/DTO دنبال کنید.
3. [آخرین گزارش خدمات](2026-10-22-service-reviews-verification.fa.md)،[تصمیم‌های مصوب](rating-review-ranking-decision-log.fa.md) و [ورودی‌های عرضه](../runbooks/release-1-launch-inputs.fa.md) را کنار کد بخوانید؛ گزارش‌های قدیمی وضعیت زمان نگارش‌اند.

## Change Log

- 0.1.0 / 2026-10-24: راهنمای snapshot معماری موجود،شواهد تازه و محدودیت‌های انتقال؛ بدون تغییر رفتار محصول،دیتابیس،main یا وضعیت Freeze.
