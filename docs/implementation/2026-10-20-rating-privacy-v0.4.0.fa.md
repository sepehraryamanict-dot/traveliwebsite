# اجرای سیاست حریم خصوصی نظرات

نسخه0.4.0 — 2026-10-20 — Partial Slice1C. وضعیت اجرایی جاری پس از گزارش0.3.0؛ سوابق قبلی حذف یا بازنویسی نشده اند. کل review/ranking، Production Ready یا Frozen اعلام نمی شود.

## تصمیم و دامنه

مالک گزینه1 را انتخاب کرد؛ RRR-DEC-012 در Decision Log نسخه0.1.4 ثبت شد. هنگام حذف همان حساب، متن نظر و متن نسخه های قبلی پاک می شود؛ مشارکت حساب در نمایش و میانگین عمومی حذف می شود. شناسه مستعار و حداقل داده فنی غیرمتنی مانند score/version/time و شواهد سفارش/مالی حفظ می شوند. تصمیم011 حفظ تاریخچه برای حساب فعال همچنان معتبر است. هیچ تصمیم003 یا005 تا010 مصوب نشده است.

فایل های متاثر پیش از تغییر مشخص شدند: سرویس موجود privacy، adapter حریم خصوصی ratings، repository خواندن/نوشتن نظرات، migration جدید004، توضیح فرم PrivacyControls، fixture و آزمون های integration/upgrade، Decision Log و برنامه و ledger. معماری موازی، dependency جدید، بازنویسی مدل Product/Order، تغییر DOCX یا migrationهای قبلاً اعمال شده انجام نشد.

## رفتار پیاده شده و شاهد کد

- `src/modules/privacy/service.ts`: خروجی EXPORT اکنون productRatings خود شخص و نسخه های آن را شامل می شود. DELETE در همان تراکنش و پس از pseudonymization، پاک سازی متن را اجرا می کند؛ سپس درخواست کامل می شود. exportهای موجود طبق جریان قبلی باطل و result آن ها پاک می شوند. دوباره پردازش درخواست کامل شده، redaction/audit تکراری ایجاد نمی کند.
- `src/modules/ratings/infrastructure/privacy.ts`: شرط کاربر حذف شده و DELETE معلقِ متعلق به همان کاربر را بررسی می کند؛ lock کاربر از سرویس privacy و سپس lock مرتب نظرات، با edit/hide سازگار است. body نظرات و نسخه ها NULL و نظر HIDDEN می شود. نسخه/امتیاز/زمان snapshotهای پیشین تغییر نمی کند؛ ratingId و اتصال سفارش پابرجاست. metadata حسابرسی فقط policy و شمارش دارد، نه متن.
- پاک سازی بر اساس صاحب نظر است، نه recordedById. حذف حساب مدیر، متن نظری را که برای خریدار دیگر مدیریت کرده پاک نمی کند. خواندن export، whitelist است و دلیل خصوصی مدیر یا شناسه recorder در آن نیست.
- `prisma/migrations/202610200004_rating_privacy_redaction/migration.sql`: فقط تابع محافظ تاریخچه را جایگزین می کند؛ هیچ UPDATE/DELETE یا backfill هنگام deployment ندارد. استثنای trigger فقط تغییر body غیرNULL بهNULL با برابری تمام ستون های دیگر، صاحب حذف شده و درخواست DELETE معلق است. حذف ردیف، تغییر score/version و بازگرداندن متن همچنان رد می شوند؛ session flag فراگیر یا خاموش کردن trigger نداریم.
- `src/modules/ratings/infrastructure/repository.ts`: نوشتن مدیر روی نظر صاحب حذف شده رد می شود. publicView با یک SQL/snapshot، فهرست محدود و count/sum/average هم دامنه می دهد؛ فقط PUBLISHED و صاحب حذف نشده و محصول دارای نسخه منتشرشده Travel Shop/Souvenir Shop. HIDDEN، legacyNULL و Jeweli کنار گذاشته می شوند؛ داده کم به score جعلی صفر تبدیل نمی شود و میانگین مجموعه خالی NULL است. orderId/userId و تاریخچه یا دلیل مدیریت در DTO عمومی نیستند. این query هنوز به صفحه عمومی reviews متصل نشده است.
- `src/components/privacy/privacy-controls.tsx`: متن توضیح فرم موجود حذف حساب با سیاست جدید همسو شد. POST موجود privacy همچنان session مالک و same-origin را کنترل می کند؛ API موازی ساخته نشد. فرم های جدید ثبت و ویرایش نظر در این نوبت ساخته نشده اند.

## آزمون و رفع خطا

| بررسی | نتیجه | شاهد در .local |
| --- | --- | --- |
| RED سیاست privacy |3 شکست/1 موفق؛ export ناقص و باقی ماندن متن پس از delete/race | rating-privacy-red.log |
| GREEN هدفمند نهایی |16/16 در3 فایل؛7 مورد جدید privacy/public scope +7 edit +2 privacy قبلی | rating-privacy-public-green3.log؛ fixture بعداً از مسیر واقعی انتشار اصلاح شد و full suite زیر آن را پوشش می دهد |
| Unit کامل |432/432 در125 فایل | rating-privacy-unit.log |
| Integration کامل نهایی |144/144 در42 فایل، exit0 | rating-privacy-integration-green.log |
| ارتقا از DB populated |2/2؛ حفظ امتیاز قدیمی و حفظ تمام body/history موجود هنگام004؛ deploy مجدد بدون purge | rating-privacy-upgrade.log |
| TypeScript | typecheck پس از بازتولید cache exit0؛ tsc نهایی نیز exit0 | rating-privacy-typecheck-green.log و rating-privacy-tsc-final.log |
| lint و diff | هر دو exit0؛ diff-check با هشدارهای CRLF موجود | rating-privacy-lint-final2.log و rating-privacy-diff-check.log |
| پیش نمایش | GET /fa برابر200، همان پورت3000 و دیتابیس قبلی | preview-privacy.stdout.log |

اولین اجرای کامل integration برابر141 موفق/3 شکست بود؛ هر سه در public-search.test.ts و ناشی از fixture جدید این کار بود: definition{} به عنوان محصول منتشرشده فاقد specifications بود. فقط fixture اصلاح شد تا ProductManagementService واقعی، snapshot کامل و provenance معتبر سوغات بسازد؛ منطق جست وجو و انتظارهای آزمون تضعیف نشدند. اجرای کامل مجدد144/144 سبز است. پیش از آن یک enum اشتباه در query (SOUVENIRS به جای SOUVENIR_SHOP موجود) و خطاهای setup fixture نسبت به stock FK/identity immutable هم رفع شدند؛ این خطاهای setup، اثبات شکست سیاست کسب وکار شمرده نمی شوند.

## اعمال امن روی لوکال

004 پس از آزمون هدفمند و دو آزمون ارتقا روی همان cluster `C:/Users/weedo/AppData/Local/Temp/traveli-test-db/run-eOjp4Z`، پورت53987 و traveli_test اعمال شد. پیش و پس از migration، hash مقادیر همه64 جدول کاربردی و222 ردیف یکسان بود؛ هیچ حساب یا نظر preview برای تست حذف نشد. مدرک: `.local/preview-preservation-privacy-20261020.json` و `.local/rating-privacy-preview-migrate.log`. schema Prisma در004 تغییر نکرد و نیاز به regenerate جدید نبود.

typecheck نخست روی یک فایل تولیدی خراب `.next/dev/types/validator.ts` شکست خورد. فقط Next شناسایی شده متوقف شد و پوشه دقیق cache با کنترل مسیر به `.local/dev-types-before-privacy-20261020` منتقل شد؛ حذف دائمی انجام نشد و قابل بازیابی است. سپس typecheck موفق و Next پنهان با همان DB اجرا شد؛ PostgreSQL در این کار متوقف یا بازسازی نشد. از launcher قدیمی dev-local که DB جدید می سازد استفاده نشد.

backup سرد مرحله قبل در `.local/preview-db-backup-20261020` و شواهد محلی در Git ignore باقی هستند. داده/backup یا credential به مخزن/گزارش عمومی منتقل نشده است. GitHub، production و DOCX ورودی تغییر نکرده اند؛ commit/push/merge انجام نشد.

## مرز تکمیل و ادامه

TRV-RRR-AUD-007 برای export و حذف متن در DB فعال این زیرمجموعه پوشش یافته، اما کل privacy/reviews بسته اعلام نمی شود. ثبت اولیه با eligibility واقعی سفارش تحویل شده، فرم های ثبت/ویرایش و صف مدیر، اتصال نمایش عمومی و رتبه بندی، سناریوی کامل submit/export/delete و E2E هنوز بازند. tests fixture تحویل همچنان اثبات checkout یا سرویس مجاز submit نیست.

build، E2E، آزمون بصری مرورگر و بازبینی مستقل کامل در این نوبت انجام نشده اند؛ HTTP200 جای آن ها نیست. هیچ ادعای انطباق حقوقی یا پاک شدن backupها مطرح نیست. این سیاست متن DB فعال را هنگام درخواست جدید حذف حساب پاک می کند؛ backfill حساب های از قبل حذف شده بدون inventory/مجوز اجرا نشده است.

برای بازیابی production در آینده: backup حاوی متن قدیمی نباید مستقیماً در معرض کاربران قرار گیرد. پیش از بازگشایی دسترسی باید شواهد حذف های بعد از زمان backup از منبع قابل اتکا بازیابی و redaction بازاعمال و خروجی عمومی/صادرات بررسی شود. دفتر پایدار حذف برای replay و چرخه نگهداری backupها هنوز جزو gate عملیاتی production است؛ اجرای خودکار یا تست restore پس از حذف در این مرحله ادعا نشده است. نسخه فعلی preview پیش از این قابلیت نظر کاربری نداشته و هیچ purge واقعی روی preview اجرا نشد.

## Change Log

- 0.4.0 / 2026-10-20: ثبت و اجرای012 در جریان موجود privacy، استثنای محدود متن در تاریخچه، export خصوصی، query عمومی هم snapshot، پوشش تست و اعمال004 بدون تغییر داده لوکال، ثبت خطاهای واقعی و محدودیت های باقیمانده. نسخه قبلی گزارش تاریخی باقی ماند.
