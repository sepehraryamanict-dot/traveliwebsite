# طرح اجرایی چهار صفحه تراولی

نسخه0.1.0 — مبنا: سند چهار صفحه و ممیزی2026-10-24،HEAD4eafc5b. مالک گفت «با تصمیم‌های فنی خودت ادامه بده» و اختیار نهایی ارزیابی/نشان الی را منحصر به خود الی کرد؛ gate پرسش‌های طراحی کنار گذاشته شد. انتخاب‌های فنی زیر متعلق به اجراکننده‌اند،نه نقل‌قول تصمیم تجاری مالک.

## هدف و مرزها

دو route واقعی /fa/choosing-guide و /fa/compare؛ توسعه ProductDetail سفر/سوغات و سبد فعلی. همه به backend معتبر متصل،بدون امتیاز/وزن/موجودی/مدرک جعلی. Checkout/Cart/ProductRating/ServiceReview بازنویسی نمی‌شوند؛ Jeweli/Gallery از rating/compare عمومی مستثنا. هویت فروشگاه‌ها،RTL/Vazirmatn و tokens موجود حفظ شوند.

## رویکرد انتخاب‌شده

1. توسعهٔ افزایشی همان ماژول ratings و اجزای محصول/commerce: انتخاب فنی،چون مجوز/aggregate/history موجود قابل استفاده‌اند.
2. ساخت subsystem موازی یا تبدیل review خرید به مدل عمومی جدید: رد؛ تکرار و migration پرریسک.
3. ساخت صرفاً صفحهٔ نمایشی: رد؛ سند backend،مدیریت و پذیرش واقعی می‌خواهد.

## قرارداد حاکمیت

هویت الی از متغیر سروری ELI_APPROVER_USER_ID می‌آید و باید با id حساب فعال همان شخص برابر باشد. Admin و حتی Super Admin بدون این تطبیق حق publish ارزیابی/نشان ندارند؛ هیچ actorId/approver از فرم پذیرفته نمی‌شود. در صورت پیکربندی‌نشدن هویت،آماده‌سازی داده ممکن ولی تایید نهایی بسته است. این مرحله حساب شخصی الی را حدس نمی‌زند یا حساب مدیر را خودکار الی نمی‌کند.

مدیر یا خود الی می‌تواند draft آماده و محتوای نامعتبر را archive کند؛ publish مجدد ارزیابی/claim فقط الی. انتشار معیار و metadata لینک توسط مدیر مجاز است؛ لینک بررسی،نشان تایید نیست. شواهد متنی/مرجع خصوصی با توضیح عمومی جدا هستند؛ نه upload جدید و نه fetch/embed URL بیرونی ساخته می‌شود.

## داده و گردش کار

EvaluationProfile با FK دسته و تعریف draft؛ EvaluationProfileRevision immutable با snapshot و نسخه. برای هر دسته یک profile پایدار،با pointer نسخه منتشرشده. criteria با id پایدار،label،وزن صحیح درصد0–100،active/mandatory/critical و آستانه coverage قابل تنظیم (پیش‌فرض80 مطابق سند). جمع وزن active دقیقاً100؛ بدون وزن نمونهٔ تولیدی.

ProductEditorial با FK محصول،kind EVALUATION/MEDIA/CLAIM،draft/version و published pointer؛ ProductEditorialRevision immutable با FK رکورد،actor،نسخه و در صورت کاربرد profileRevision/evaluationRevision. این‌ها مفاهیم فاقد معادل فعلی‌اند،نه مدل موازی خرید/سبد/review. قید/ایندکس و هویت ثابت در DB؛ snapshot قیمت/ratings فعلی دست‌نخورده.

هر save/publish/archive نسخه و audit دارد؛ pointer فقط با publish/withdraw تغییر می‌کند و draft جدید نمایش قدیمی را خراب نمی‌کند. همه mutationها پس از قفل actor فعال و role تازه،سپس target با ترتیب ثابت و CAS انجام شوند. create/update/publish هیچ role ورودی کلاینت ندارد.

ارزیابی به نسخهٔ منتشرشدهٔ profile همان دستهٔ snapshot عمومی محصول وابسته است؛ criteria snapshot تاریخی حفظ می‌شود. امتیاز1–5 با نیم‌امتیاز؛ null ثبت‌نشده. N/A فقط برای معیار غیرmandatory و غیرcritical مجاز؛ از مخرج خارج. coverage بر مبنای وزن قابل‌اعمال؛ mandatory باید امتیاز داشته باشد. انتشار score نیازمند threshold و mandatory؛ شکست/نامعلوم معیار حیاتی اعطای نشان وابسته را مسدود می‌کند،نه اینکه امتیاز بالا جبران کند.

Claim شامل نوع،scope/explanation عمومی،مرجع/متن مدرک خصوصی،issued/review/expiry و در عناوین الی FK نسخه ارزیابی است. دورهٔ پیش‌فرض تجاری اختراع نمی‌شود؛ تاریخ‌های صریح و معتبر لازم‌اند و claim منقضی/موعدبازبینی‌رسیده عمومی نیست. تغییر/خروج ارزیابی مرجع،نشان قدیمی را به تایید ارزیابی جدید تبدیل نمی‌کند. وضعیت اصالت قبلی سوغات grant جدید نمی‌سازد.

MEDIA شامل stage INITIAL/ONE_YEAR/THREE_YEAR،platform،URL http/https بدون credentials،title/summary/date/order؛ HTML/embed ممنوع. هر مرحله رکورد مستقل،عدم وجود بررسی بلندمدت صریح.

## خواندن عمومی و مقایسه

DTO whitelist فقط snapshotهای منتشرشده و محصول عمومی معتبر؛ privateEvidence،actor/notes و draft حذف. حذف/غیرفعال‌شدن حساب تاییدکننده یا تغییر دستهٔ snapshot محصول نباید تایید نامعتبر نشان دهد. readهای ارزیابی/claim/profile در snapshot سازگار.

هم‌دسته در اجرای اول: storefront و categoryId دقیق برابر؛ نه والد/خواهر یا تبدیل واحد/نام دلخواه. categoryId برابر،profile پایدار یکسان می‌دهد؛ نسخه‌های متفاوت با نسخهٔ خود نمایش داده می‌شوند،تاریخچه recalculation نمی‌شود. مشخصات آزاد فقط با کلید یکسان تراز می‌شوند؛ داده گمشده «ثبت نشده»،نه0.

انتخاب مقایسه در query ids (2–4 id یکتا)،بدون جدول انتخاب جدید. ورود با0/1محصول صفحهٔ انتخاب دارد؛2–4 ناسازگار/جعلی کنترل می‌شود و داده draft/ممنوع افشا نمی‌شود. فرم انتخاب/جایگزینی از listing/detail/guide قابل ورود و URL قابل اشتراک. داده و candidate query محدود؛ server مرجع eligibility/قیمت/موجودی. هیچ ranking prior ثابت یا وزن کمتر Unverified خودکار فعال نمی‌شود؛ تابع تنظیم‌شده فقط با پارامتر صریح قابل آزمون است،میانگین عمومی خام باقی می‌ماند.

## UI و اتصال

ProductDetail slot تجربه الی بلافاصله پس از خلاصه خرید،سپس توضیحات/مشخصات/provenance و نظرات موجود. راهنما تعاریف چهار مفهوم،چهارعنوان،فرمول/coverage/null/N/A،کمبود نمونه،شفافیت و profileهای واقعی را نشان می‌دهد؛ نبود profile حالت صادقانه دارد.

Compare جدول RTL با scroll افقی قابل دسترس/بدون trap،نام ردیف،قیمت،availability،rawmean/count،Eli criteria/version/claim،مشخصات و حذف/تعویض/خرید مجاز. کمتر ازدو حالت انتخاب،نه0/5ساختگی.

Cart renderer از page server جدا و وضعیت‌ها قابل آزمون؛ empty/unknown subtotal/stock/dirty-version حفظ،لینک سوغات و بازگشت مناسب،Checkout CTA تنها برای اقلام READY و subtotal معتبر. financial policy و رزرو فعلی عوض نمی‌شوند.

Admin /fa/admin/editorial و [id]،profiles و [id] زیر همین مسیر؛ JSON ویرایشگر schemaدار برای معیار/score به‌همراه راهنمای فارسی،فرم‌های فیلددار نوع/هدف/URL/مدرک؛ همه عملیات واقعی و versioned. تعیین identity فقط config سرور،نه دکمهٔ خوداعطایی مدیر.

## پذیرش و تحویل

تست RED/GREEN domain،DB،CAS/roles/Eli-only،FK/snapshot،DTOprivacy،compare،SSR و cart. migration موقت سپس upgrade داده‌دار؛ preview فقط همان cluster با حفظ داده. unit/integration/lint/typecheck/build و HTTP؛ browser/visual/مرور مستقل در صورت محدودیت Unperformed/Open،نه دورزدن. گزارش فارسی فایل قابل ذخیره همراه محدودیت‌ها و راهنمای Admin. بدون push/merge/production/Freeze تازه.
