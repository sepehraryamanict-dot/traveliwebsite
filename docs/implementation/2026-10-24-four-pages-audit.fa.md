# ممیزی پیش از اجرای چهار صفحه تراولی

نسخه0.1.0 — 2026-10-24 — مرحلهٔ بررسی و تعیین دامنه؛ کد محصول یا دیتابیس در این مرحله تغییر نکرده است.

## مبنا

درخواست مالک: ساخت/ویرایش چهار صفحهٔ سند TRAVELI_Implementation_Spec_4_Pages_FA_v1.0.docx. منبع خوانده‌شده: C:/sepehr/Т Я Λ V 'Σ L i/DOCS/TRAVELI_Implementation_Spec_4_Pages_FA_v1.0.docx؛ SHA256:

`37017ED6BDC1135FDEB32F0265EFEDA51CEB1B0F1A7DA5B1093F69DE5DB1A5C1`

تمام متن515پاراگراف در ترتیب XML و19جدول استخراج/خوانده شد؛ تصویر ضمیمه ندارد. شماره‌های P در این گزارش موقعیت پاراگراف منبع هستند،نه شمارهٔ صفحه. این بررسی تایید بصری DOCX نیست و فایل اصلی ویرایش نشده است.

مبنای کد: worktree souvenir-shop،شاخه codex/home-navigation-redesign،HEAD4eafc5bc78d1001f3de82b77ccda93d072f8af52؛ git status پیش از این گزارش پاک بود. main قدیمی GitHub مبنای تغییر نیست. schema،migrationهای موجود،صفحات/اجزا،guards،tokens و آزمون‌ها بررسی شدند.

## پوشش و بازاستفاده

| قابلیت | طبقه‌بندی | شاهد/اقدام |
|---|---|---|
| جزئیات Travel Shop/Souvenirs | موجود،نیازمند توسعه | ProductDetail مشترک؛ قیمت،مشخصات،PurchaseControl،ProductReviews و منشأ سوغات حفظ شوند |
| امتیاز و متن کاربران | موجود و قابل استفاده | ProductRating/Revision،خرید تحویل‌شده،تاریخچه،hide،throttle،aggregate و privacy؛ بازنویسی نشوند |
| نظرات خدمات | موجود و قابل استفاده،خارج تغییر UI compare | ServiceReview مستقل؛ برچسب تاییدنشده و تصمیم003/014/015 حفظ شوند |
| Cart/Stock/CartItem | موجود و قابل استفاده | domain/cart،CommerceService،PrismaCommerceRepository؛20خط،تعداد1–99،مالک/نسخه/قفل و subtotal |
| سبد UI | موجود،نیازمند توسعه | empty state فقط جوولی/تجهیزات را نام می‌برد؛ لینک سوغات و بازگشت روشن،چیدمان/وضعیت‌ها و handoff باید بازبینی شوند |
| Checkout/PhysicalOrder | موجود و قابل استفاده | snapshot مالی،رزرو/expiry،idempotency و کنترل قیمت؛ بازنویسی خارج دامنه |
| Choosing Guide | غایب | route پیشنهادی /fa/choosing-guide در کد یافت نشد و HTTP404 |
| Product Comparison | غایب | route پیشنهادی /fa/compare در کد یافت نشد و HTTP404؛ جدول persistent جدید برای انتخاب لازم نیست |
| پروفایل معیار/وزن نسخه‌دار و EliEvaluation | غایب | مدل/سرویس معادل در schema و src/modules پیدا نشد؛ public profile فرضی نباید ساخته شود |
| ReviewEntry لینک بررسی الی | غایب | INITIAL/ONE_YEAR/THREE_YEAR با metadata و URL؛ نه embed/hosting |
| Verification claim/grant با evidence خصوصی | غایب | authenticityStatus/Evidence سوغات معادل grant عمومی جدید نیست |
| مدیریت تخصصی معیار/الی/رسانه/نشان | غایب | guards/layout/audit موجود قابل بازاستفاده؛ پنل جدید باید به داده و مجوز واقعی متصل شود |
| ظاهر/SEO | موجود و قابل استفاده | tokens فعلی،Vazirmatn تیترها،RTL،pageMetadata و پوسته‌های مستقل فروشگاه حفظ شوند |

فایل‌های مهم موجود:

- src/app/fa/travel-shop/[slug]/page.tsx و souvenirs/[slug]/page.tsx.
- src/components/products/product-detail.tsx،product-card.tsx،catalog-list.tsx و souvenir-catalog.tsx.
- src/app/fa/cart/page.tsx و actions.ts؛ components/commerce/cart-forms.tsx،purchase-control.tsx،use-retained-draft.ts.
- src/modules/products/domain/{types,validation,taxonomy}.ts و infrastructure/published.ts.
- src/modules/commerce/{application/service.ts,infrastructure/repository.ts,infrastructure/eligibility.ts,infrastructure/checkout.ts}.
- src/modules/ratings/؛ src/lib/auth/guards.ts؛ src/modules/identity/authorization.ts.
- prisma/schema.prisma و migrationهای موجود تا202610210001_service_reviews.
- src/app/globals.css؛ components/navigation/site-frame.tsx و public-footer.tsx؛ modules/seo/{metadata,route-policy}.ts.

## تفاوت سند با نسخهٔ فعلی و تعارض‌ها

1. منبع P23–52 از snapshot main و بدون دسترسی به لوکال تهیه شده است. ادعای نبود review در renderer با نسخهٔ فعلی تطبیق ندارد؛ ProductReviews روی دو مسیر واقعی متصل است. یافتهٔ قبلی TRV-RRR-AUD-004 دوباره به‌عنوان فقدان ثبت نمی‌شود.
2. P106/409/454 چهار وضعیت moderation مطرح می‌کند،ولی تصمیم مصوب RRR-DEC-004 انتشار فوری و011 تاریخچه و hide بدون بازنشر را تعیین کرده‌اند. سند P13/74 تقدم تصمیم‌های بالادستی را می‌پذیرد. خودکار PENDING کردن review یا انتشار legacy مجاز نیست.
3. P244 شرط ارتباط مجاز را کلی مطرح می‌کند؛ نسخهٔ فعلی requiresExperienceLink فقط برای JEWELI است و Travel Shop/سوغات فروش مستقل دارند. برای retail دوباره وابستگی اجباری روایت ساخته نشود.
4. P267–269 خدمات را «آیندهٔ مدل» می‌نامد؛ مدل/فرم آن اکنون اجرا شده‌اند. این مرحله حق تخریب یا ادغام نظرات خدمات و خرید ندارد.
5. P396 وزن کمتر برای Unverified در ranking مشروط به سیاست مصوب است؛ DEC008 و تنظیم m هنوز بازند. میانگین خام موجود عوض نشود و prior/وزن فرضی وارد نشود.
6. RRR-DEC-005/010 دربارهٔ اختیار تایید شخصی الی و grant/مدرک بازند. این سند نیز approver را لازم می‌داند اما مشخص نمی‌کند چه نقش/هویتی نمایندهٔ الی است. تایید بارگذاری سند به‌تنهایی تصویب اختیار مدیر برای اعطای نشان الی نیست.
7. RRR-DEC-009 دربارهٔ هم‌دسته بودن به P274/365 مرتبط است. ProductCategory فعلی والد/فرزند دارد؛ specifications کلید/مقدار آزادند. نگاشت فیلدهای مقایسه و سازگاری پروفایل باید در طرح صریح باشد،نه تبدیل واحد/کلید حدسی.
8. authenticityEvidence سوغات در خروجی فعلی متن عمومی است. نباید همان فیلد را بدون بررسی منشأ،مدرک خصوصی جدید یا تایید خودکار organic/Traveli Verified فرض کرد؛ افشای مدرک جدید باید جداگانه ممنوع شود.
9. معیارها و وزن‌های P378–392 نمونه‌اند؛ مدل/مدیریت قابل ساخت است اما پروفایل عمومی و امتیاز/نشان بدون دادهٔ مصوب نباید seed شوند.
10. فهرست ایرادها با namespace جدید تکرار نشده است: خلأهای معیار/الی/نشان/مقایسه به TRV-RRR-AUD-005 و تصمیم‌های005–010 موجود نگاشت می‌شوند. موارد امنیتی این گزارش کنترل موردنیازند،نه ادعای آسیب‌پذیری عملی اثبات‌شده.

## دامنهٔ اثر برای طرح و برنامهٔ بعدی

دو route جدید راهنما/مقایسه؛ توسعهٔ detail و cart موجود؛ لینک ورود از listing/detail/guide/footer؛ سرویس و DTO published-only؛ معیار/ارزیابی/لینک/claim در ماژول دامنهٔ سازگار؛ پنل مدیریت حداقلی با نقش/نسخه/audit. تنها پس از طرح مصوب،نام مدل‌ها/FKها و migration افزایشی دقیق تعیین شوند؛ هیچ نام مفهومی سند دستور ساخت موازی نیست.

حفظ الزامی: Product/ProductRevision،ratings/history/privacy،Cart/Stock/PhysicalOrder،provenance سوغات،جداسازی storefront و عدم rating/compare برای Jeweli/Gallery. Guest Cart،coupon،gift card،save-for-later،مالیات/ارسال تجاری جدید،رزرو خدمات و بازنویسی checkout خارج دامنه‌اند.

آزمون‌های لازم در برنامه: وزن100/پوشش/null/N/A/mandatory/critical و snapshot؛ RBAC و evidence خصوصی؛2–4محصول هم‌دسته منتشرشده و ورودی جعلی؛ خرید و مرور سفارش بدون رگرسیون؛ سبد empty/stock/withdrawal/conflict/dirty input/ownership؛ واحد/DB/upgrade/restore و QA مرورگری390/1280 در صورت دسترسی مجاز. محدودیت قبلی browser/مرور مستقل دور زده نمی‌شود و Unperformed هرگز Pass نیست.

راه بازگشت باید پیش از تغییر دیتابیس تدوین شود: migration افزایشی روی DB موقت و upgrade پرشده؛ حفظ همان preview با baseline/backup؛ rollback کد سازگار با schema،نه حذف جدول/بازنویسی تاریخچه. هیچ migration،seed یا maintenance preview در این ممیزی اجرا نشده است.

## شواهد این مرحله

- npm test تازه:444/444،131فایل،exit0،38.85s؛ .local/four-pages-20261024-baseline-unit.log.
- HTTP: /fa/choosing-guide404؛ /fa/compare404؛ /fa/cart ناشناس به /fa/login می‌رود و صفحهٔ ورود200 است.
- integration،migration،build،کنترل بصری یا session E2E جدید اجرا نشده‌اند؛ نتایج2026-10-22 شواهد تاریخی‌اند.
- اصل DOCX و کد/DB محصول دست‌نخورده‌اند؛ این گزارش هنوز implementation plan یا طرح تصویب‌شده نیست.

## تصمیم لازم پیش از قطعی‌کردن طرح

RRR-DEC-005: اختیار تایید نهایی ارزیابی و چهار عنوان الی باید فقط شخص الی باشد یا مدیر سایت هم مجاز باشد؟ هویت واقعی با حساب اختصاصی و مجوز سمت سرور تعیین شود؛ نام نمایشی یا createdBy محصول مجوز اعطای نشان نیست.

وزن‌های دقیق،شواهد/انقضا و نگاشت مالکیت فروشنده همچنان باز می‌مانند؛ زیرساخت بدون انتشار داده/نشان ساختگی قابل طراحی است. تصمیم جدیدی در Decision Log ثبت نشده است.

## Change Log

- 0.1.0 / 2026-10-24: بررسی سند و تطبیق با HEAD فعلی،طبقه‌بندی reuse،تعارض‌ها و شواهد baseline؛ بدون پیاده‌سازی یا تغییر سیاست.
