# Rating Review and Ranking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task after owner review. Steps use checkbox (`- [ ]`) syntax for tracking. Delegation requires separate owner authorization.

**Goal:** توسعه سیستم واقعی امتیاز کاربران، ارزیابی الی، رسانه بررسی، تایید اعتماد، مقایسه و رتبه بندی، با استفاده از کد موجود و بدون حذف داده.

**Architecture:** گسترش ماژول ratings موجود در Modular Monolith؛ حفظ ProductRating و ارتباط با سفارش، هویت و محصولات پایدار. ارزیابی تحریریه، نظر کاربران، claim verification و ranking قراردادهای مجزا خواهند داشت. داده عمومی فقط از DTOهای whitelist و نسخه تاییدشده استخراج می شود.

**Tech Stack:** npm، Node24، Next App Router، React، TypeScript، PostgreSQL/Prisma، Better Auth، Zod، Vitest و Playwright موجود. dependency جدید پیشنهاد نشده است.

**Spec:** `C:/sepehr/Т Я Λ V 'Σ L i/DOCS/TRAVELI_Rating_Review_Ranking_Implementation_Spec_FA.docx` v1.0، SHA256 `F4DC4CBE32BF44195B6F79EFB7D8E2C52466EF41D6B40455B296A21315ABAD72`؛ همراه `docs/implementation/2026-10-20-rating-review-ranking-audit-v0.1.0.fa.md`.

نسخه برنامه0.1.6 / تاریخ2026-10-20 / **Decisions001/002/003/004/011/012/013/014 approved; Partial Slice1A–1D implemented**. جریان واقعی نظر کالا از خرید تحویل شده تا ثبت، ویرایش، تاریخچه، پنهان سازی مدیر و پاک سازی حریم خصوصی به UI متصل شد؛ نمایش عمومی و میانگین/تعداد و فیلتر/مرتب سازی خام به Travel Shop و سوغات متصل اند. migration002/003/004 قبلاً روی همان DB preview با تطبیق داده اعمال شدند؛ در1D migration یا داده نمایشی جدید اعمال نشده است. سیاست خدمات003/014 مصوب است ولی schema، سرویس و فرم خدمات هنوز اجرا نشده اند. گزارش جاری: `docs/implementation/2026-10-20-rating-retail-flow-and-home-v0.5.0.fa.md`؛ گزارش های قبلی شواهد تاریخی اند. کل قابلیت، independent review، E2E/visual و آمادگی production باز می مانند.

## Global Constraints

- معماری موجود حفظ شود؛ اسامی مدل های spec مفهومی اند و مجوز ساخت معادل تکراری نیستند.
- امتیاز کاربران1 تا5؛ parser فعلی retail عدد صحیح است. نیم امتیازِ الی با امتیاز کاربران یکی نشود. ارزیابی نشده null/N/A، نه0.
- مجموع وزن های فعال پروفایل100؛ حداقل پوشش اولیه80% و همه معیارهای اجباری برای انتشار. آستانه قابل تنظیم و نسخه دار است.
- معیار حیاتی مستقل از میانگین است؛ critical threshold و شروط آن قبل از انتشار پروفایل باید صریح تایید شوند.
- چهار عنوان الی و Traveli Verified از raw rating و ranking score مستقل؛ تایید دستی و دلیل لازم؛ آستانه های4.0/4.2/4.6 و وزن های ranking هنوز پیشنهادی اند.
- Jeweli و Gallery امتیاز و رتبه بندی عمومی کاربران ندارند؛ درخواست مستقیم سرور هم باید رد شود.
- عدم رزرو فعلی نباید به ساخت نشان Verified Booking یا تایید حضور فرضی تبدیل شود.
- طبق004، review جدید بلافاصله PUBLISHED است و مدیر بعداً می تواند HIDDEN کند؛ pre-moderation/PENDING پیش فرض نیست. legacy بدون شاهد NULL است. طبق011 مالک بدون محدودیت زمانی با تاریخچه ویرایش می کند و hidden بازنشر نمی شود؛ طبق012 متن نظر و تاریخچه متنی پس از حذف حساب پاک و از عمومی خارج می شوند. گسترش وضعیت ها مطابق نیاز و تصمیم بعدی، نه خلاف انتشار فوری انجام شود.
- Review media در نسخه اول فقط metadata/link؛ بدون hosting ویدئو، واکشی خودکار URL، ingest، arbitrary HTML/iframe یا Story Viewer.
- مقایسه2 تا4 محصول Travel Shop/Souvenirs، یک دسته طبق RRR-DEC-009؛ مقدار ناموجود N/A.
- فیلترهای صریح و relevance مقدم بر recommendation؛ sponsored متمایز و برچسب دار؛ هیچ امتیاز/نشان قابل خرید نیست.
- privacy export/delete، transaction، CAS، rate limit، FK/unique و audit جزو هر slice نوشتنی هستند، نه کار اختیاری پایان پروژه.
- هیچ secret، اطلاعات سفارش، مدارک خصوصی یا moderation note در DTO عمومی/analytics/log قرار نگیرد.
- migration ابتدا روی دیتابیس تست مجزا؛ preview موجود فقط با مجوز محیط، حفظ همان cluster و تطبیق داده. production و backfill نیازمند مجوز محیط و برنامه بازگشت اند.
- هیچ commit/merge/push/deployment به طور ضمنی مجاز نیست؛ تغییرات قبلی worktree حفظ شود.

## Review Focus

1. همان user/product در دو سفارش تحویل شده باید دو نظر/امتیاز مستقل داشته باشد؛ تکرار همان سفارش/محصول نباید رکورد دوم بسازد؛ داده قدیمی بی تصمیم منتشر/پنهان نشود — Slice1/3.
2. تغییر draft پروفایل/نظر و حذف حساب همزمان نباید امتیاز عمومی یا تاریخچه را ناسازگار کند — Slice2/3.
3. target هم شناسه در دو نوع، kind نامعتبر تور/تجربه، محصول Archived و Jeweli نباید به اشتباه eligible شوند — Slice1/3/8.
4. مدرک خصوصی و URL با scheme/host جعلی نباید از projection عمومی عبور کند یا سمت سرور fetch شود — Slice4/5.
5. فهرست کم نمونه، دسته بدون prior و فیلتر ترکیبی نباید امتیاز صفر/جعلی یا رتبه بندی خارج از فیلتر بسازد — Slice7/9.

## مسیر تصمیم و معماری پیشنهادی

RRR-DEC-001 و002 تایید شده اند: مبنای لوکال و نظر/امتیاز مستقل برای هر خرید تحویل شده. قید user/product قبلی در این محدوده باید با حفظ داده به خرید/محصول تغییر کند؛ ProductRating و FKهای آن توسعه یابند، نه اینکه معادل تکراری ساخته شود. برای اهداف غیرمحصولی اتصال typed به Accommodation، Content(kind=tours)، Narrative(kind=EXPERIENCE) با invariant دیتابیسی دقیقاً یک هدف پیشنهاد می شود؛ صرف targetType/targetId بدون FK پذیرفته نیست. چگونگی ترکیب review با ProductRating و جدول پایه باید در ADR تایید شود؛ این برنامه schema نهایی تحمیل نمی کند.

گزینه های معماری برای تصمیم: (الف) گسترش هدف های typed در زیرسیستم ratings با حفظ شناسه و آرشیو ProductRating، پیشنهاد ممیز؛ مزیت یک دامنه، هزینه قیود چند نوع هدف. (ب) adapter های typed مستقل با قرارداد query مشترک؛ مزیت FK ساده، هزینه جلوگیری از تکرار منطق. (ج) جدول polymorphic بدون integrity رد می شود مگر دلیل و کنترل معادل تاییدشده وجود داشته باشد. بازنویسی Product/Content یا تبدیل اقامتگاه به SKU راه حل این قابلیت نیست.

## Slice 0  تثبیت مبنا و ADR

**Files:** این برنامه و گزارش؛ در اجرای بعدی ایجاد `docs/adr/2026-10-20-rating-review-ranking.md` و `docs/runbooks/rating-review-ranking.md`.

**Consumes:** snapshot ممیزی شده و تصمیم های مالک. **Produces:** ADR با وضعیت Accepted فقط پس از تایید، ماتریس permission، duplicate policy، target integrity و inventory migration.

- [x] سند اجرایی و مسیرهای کد موجود بررسی و با main پین شده مقایسه شد؛ هیچ بازنویسی انجام نشد.
- [x] baseline واحد: `npm test` برابر431/431 در125 فایل؛ integration/E2E جدید اجرا نشده.
- [x] RRR-DEC-001: مالک نسخه لوکال را مبنای اجرا تایید کرد؛ main قدیمی کنار گذاشته شد. شاهد در `docs/implementation/rating-review-ranking-decision-log.fa.md`.
- [x] RRR-DEC-002: مالک نظر و امتیاز مستقل در هر خرید تحویل شده را انتخاب و اجرای آن را درخواست کرد. سیاست یک رای user/product در این محدوده جایگزین شد.
- [x] RRR-DEC-004: گزینه2 انتشار فوری/احتساب در میانگین و قابلیت hide بعدی مدیر مصوب شد.
- [x] RRR-DEC-011: ویرایش همان نظر/امتیاز توسط مالک بدون محدودیت زمانی و با حفظ تاریخچه تصویب شد.
- [x] RRR-DEC-012: حذف متن نظر و تاریخچه متنی هنگام حذف حساب و خروج از نمایش/میانگین عمومی، با حداقل سوابق فنی باقی مانده، تصویب شد.
- [x] RRR-DEC-013: تحویل واقعی سپس بازپرداخت مانع نظر جدید کالا نیست؛ پیاده سازی بازپرداخت بعد از تحویل موضوع مستقل است.
- [x] RRR-DEC-003/014: نظر خدمات بدون رزرو با برچسب تجربه تاییدنشده؛ یک نظر قابل ویرایش برای هر کاربر/خدمت. تایید سیاست، تکمیل اجرای خدمات نیست.
- [ ] تصمیم های وابسته در محدوده خود با مالک بررسی شوند؛005 تا010 باز هستند. تایید سایر تصمیم ها مجوز انتخاب خودسرانه این سیاست ها نیست.
- [ ] inventory خواندنی و مجاز ProductRating/سفارش/role/تامین کننده؛ شمارش وضعیت ها، orphan و duplicate. داده واقعی در artifacts عمومی ذخیره نشود.
- [ ] ADR هدف typed، توسعه ProductRating، سیاست legacy، author/moderator/Eli و قرارداد DTO ثبت شود؛ تصمیم باز در آن Accepted نشود.
- [ ] نقشه بازیابی و snapshot مجاز، معیار پاس/رد و مسئول تایید هر slice ثبت شود. نگاشت Source اسناد تاریخی بدون بازنویسی حفظ شود.

Gate: مالک تایید کند هیچ قابلیت هم ارز بی دلیل تکرار یا حذف نمی شود. پیش از این gate، Slice1 اجرا نشود.

## Slice 1  دامنه و دیتابیس با حفظ داده

Partial checkpoint1A/1B: قید خرید/محصول، body و visibility و تاریخچه افزایشی، edit خصوصی با CAS و hide مدیر آزمون شدند. generate اکنون exit0 است؛ migration002/003 با مجوز مالک روی preview همان cluster اعمال شدند و63 جدول/222 رکورد پیشین دقیقاً حفظ شدند. کل Slice1 و جریان عمومی Slice3 هنوز تکمیل نشده اند؛ سیاست حریم خصوصی و اتصال فرم ها باز است.

**Files proposed:** Modify `prisma/schema.prisma`, `src/modules/ratings/domain/types.ts`, `validation.ts`; Create migration جدید با نام timestamp واقعی، `src/modules/ratings/application/ports.ts`, `prisma/rating-profiles.ts`; Test `tests/integration/rating-schema.test.ts`, `rating-migration.test.ts`.

**Interfaces proposed:** `RatingTarget = {kind:'PRODUCT'|'STAY'|'TOUR'|'EXPERIENCE';id:string}`؛ `assertTarget(tx,target)` که نوع و publication را تایید می کند؛ relation map نهایی وابسته به ADR. `seedEvaluationProfiles(tx)` نسخه های idempotent هشت پروفایل را provision می کند؛ هیچ رای/نشان seed نمی شود.

- [ ] تست قرمز روی DB مجزا: rating با user سفارش دیگر و محصول خارج از خط سفارش FK fail؛ rating0/6 fail؛ دو رای همان سفارش/محصول fail ولی دو سفارش تحویل شده همان user/product دو رکورد مستقل موفق؛ هدف dangling یا چند هدف fail؛ seed دوباره شمارش را تغییر ندهد. migration قید قبلی را بدون حذف رکورد به قید خرید/محصول تبدیل کند.
- [ ] `npm run test:integration -- tests/integration/rating-schema.test.ts tests/integration/rating-migration.test.ts`؛ شکست مورد انتظار نبود قرارداد/قیود جدید، نه خطای setup ثبت شود.
- [ ] migration قبلی202610190004 تغییر نکند. توسعه افزایشی review/version/profile/criteria/evaluation/media/verification/grant/vote/ranking بر اساس ADR؛ criteria رابطه ای و snapshot کنترل شده باشد، نه JSON آزاد به جای FK.
- [ ] وزن ها از §4 spec عیناً کپی و نسخه دار شوند: Travel Shop20/20/20/10/15/10/5؛ سوغات20/20/15/15/15/10/5؛ صنایع دستی25/20/15/15/10/10/5؛ ارگانیک25/20/15/15/10/10/5؛ خانگی20/20/15/15/10/10/10؛ اقامتگاه20/20/15/15/10/10/10؛ تور20/20/15/15/10/10/10؛ تجربه20/20/15/15/10/10/10. نام و ترتیب معیارها طبق همان بخش سند. اینها وزن الی اند، نه ranking.
- [ ] inventory پیش/پس و fingerprint رکوردهای موجود یکسان؛ migration از schema قبلی با legacy rows واقعی آزمایشی، FK و unique و اجرای مجدد seed پاس شود.
- [ ] راه بازگشت: کد قدیمی با ستون/جدول افزوده سازگار بماند؛ down/drop destructive نوشته نشود؛ برای شکست migration از backup آزمایش شده همان محیط استفاده شود.

Gate: مدل حفظ شناسه و integrity، migration سبز و هیچ داده موجود بی منشأ تبدیل نشده باشد. فقط schema ساخته شده به معنی تکمیل قابلیت نیست.

## Slice 2  ارزیابی الی از محاسبه تا مدیریت و نمایش

**Files proposed:** `ratings/domain/evaluation.ts`, `evaluation.test.ts`, `ratings/application/evaluation-service.ts`, `ratings/infrastructure/evaluation-repository.ts`; حداقل فرم در `src/app/fa/admin/evaluations/` و نمایش عمومی در `src/components/ratings/eli-evaluation.tsx`؛ integration `eli-evaluation.test.ts`.

**Interfaces:** `calculateEvaluation(profileSnapshot,scores): {score:number|null;coverage:number;missingRequired:string[];criticalFailures:string[];publishable:boolean}`؛ `saveEvaluation(actor,target,expectedVersion,input)`؛ `publishEvaluation(actor,id,expectedVersion)`؛ `getPublicEvaluation(target)` فقط نسخه منتشرشده.

- [ ] RED: همه امتیازهای4 با وزن های TravelShop امتیاز4/coverage100؛ یک معیار20درصدی null => coverage80 و score4؛ زیر80 یا معیار اجباری null => publishablefalse؛ وزن99/101/منفی و scoreخارج1..5 رد؛ نیم امتیاز طبق تنظیم؛ میانگین بالا critical fail را دور نزند.
- [ ] اجرای unit اختصاصی و ثبت شکست؛ سپس پیاده سازی pure domain با دقت داخلی و گردکردن فقط نمایش یک اعشار، snapshot immutable و تغییر وزن بدون بازحساب تاریخچه.
- [ ] RED integration برای unauthorized، stale version، draft-to-public isolation و audit اتمیک؛ سپس admin save/preview/publish و DTO عمومی متصل شوند.
- [ ] تست نسخه1 منتشرشده، ذخیره نسخه2 و حفظ نسخه1 عمومی تا انتشار؛ تست یک user حذف شده و نقش عزل شده نتواند publish کند.

Gate: پروفایل و ارزیابی واقعی از DB تا فرم مدیر و بخش عمومی با شواهد و معیارها کار کند. نشان انتخاب خودکار صادر نشود.

## Slice 3  امتیاز و نظر کاربران همراه moderation

Checkpoint1C: export owner-scoped و پاک سازی متن در همان تراکنش DELETE، حفاظت از نسخه های غیرمتنی و داده دیگران، race ویرایش/حذف و query عمومی یک snapshot آزمون شدند؛16 targeted و144 full integration سبز است. این به معنی تکمیل submit/eligibility، فرم ثبت/ویرایش، صف مدیر یا آزمون E2E نیست؛ checkboxهای جامع زیر تا تکمیل کل دامنه باز می مانند.

**Files proposed:** `ratings/application/review-service.ts`, `ratings/infrastructure/review-repository.ts`, `ratings/domain/review-policy.ts`, `review-policy.test.ts`; `src/app/fa/products/rating-actions.ts` یا مسیر existing-product مطابق ADR؛ `src/components/ratings/review-form.tsx`, `review-list.tsx`; Modify `src/modules/privacy/service.ts`, صفحات سفارش؛ Test `tests/integration/product-reviews.test.ts`, `review-moderation.test.ts`, `review-privacy.test.ts`.

**Interfaces:** `submitReview(actor,target,input)`؛ `moderateReview(actor,id,expectedVersion,action,reason)`؛ `getPublicRatingSummary(target)` با `{average:number|null,count:number,publishedReviewCount:number,distribution:number[]}`؛ `getReviewAccess(actor,target)` بدون افشای orderId. امضای ورودی order/verified نپذیرد؛ policy version در service ثبت شود.

- [ ] RED DB: anonymous401، دیگر خریدار/PAID-only/SHIPPED-only رد، DELIVERED با مدرک و همان line مجاز، admin بدون خرید رد؛ Jeweli/Gallery و archived target مستقیم رد؛ score/owner جعلی رد.
- [ ] RED برای دو submit همزمان، ویرایش stale، user حذف شده، refund مطابق تصمیم قبلی، target type mismatch، rate limit مشترک چند process و supplier-owner طبق منبع تاییدشده.
- [ ] writer transaction با lockهای هماهنگ user/order/product و CAS، ProductRatingThrottle واقعی، constraints و audit پیاده شود. ثبت مصرف rate limit در درخواست ناموفق به صورت ناخواسته rollback نشود؛ آن مسیر تست شود. از existing order evidence استفاده شود؛ کنترل UI کافی نیست.
- [ ] ثبت موفق review جدید بلافاصله PUBLISHED و در count/average/list/ranking عمومی باشد؛ HIDDEN و legacyNULL وارد نشوند مگر legacy بعداً با تصمیم/منشأ تعیین تکلیف شود. ویرایش و تاریخچه طبق011 و پاک سازی پس از حذف حساب طبق012؛ mean و count با یک scope و snapshot خوانده شوند. Query پایه فهرست/میانگین در1C اجرا شد؛ اتصال به submit/UI/ranking هنوز باز است.
- [ ] Unverified خدمات تنها پس از RRR-DEC-003 و تغییر دامنه مصوب؛ بدون backend booking، VerifiedBooking=false. تور از Content و تجربه از Narrative معتبر خوانده شود.
- [ ] review متن به صورت متن امن، بدون HTML دلخواه؛ helpful vote یکتا و گزارش abuse با سیاست مصوب؛ مدیر متن، private reason و شواهد را در DTO عمومی ندهد.
- [ ] privacy export نظرات/امتیاز خود کاربر؛ حذف حساب نوشتن را ببندد و contributions مطابق policy از عمومی حذف شوند. تست race export/delete/submit و owner-scoped download.
- [ ] فرم واقعی در جزئیات retail، ورودی سفارش تحویل شده، صف مدیر و list عمومی متصل و feedback pending/error/eligibility ارائه شود.

Gate: یک جریان واقعی ثبت تا moderation و انتشار روی DB تست پاس؛ schema و ستاره نمایشی کافی نیست. سیاست تکرار/خدمات/legacy بدون تصمیم قطعی وارد نشود.

## Slice 4  رسانه بررسی و مراحل مستقل

**Files proposed:** `ratings/domain/review-media.ts`, `review-media.test.ts`, `ratings/application/media-service.ts`, `ratings/infrastructure/media-repository.ts`, `src/components/ratings/eli-experience.tsx`, `src/app/fa/admin/evaluations/[id]/media/`; Modify `src/components/products/product-detail.tsx`; Test `tests/integration/review-media.test.ts`.

**Interfaces:** `saveReviewMedia(actor,seriesId,input)`؛ `listPublicReviewMedia(target)` فقط published entries؛ target و series و evaluation به هم تعلق داشته باشند.

- [ ] RED: INITIAL/ONE_YEAR/THREE_YEAR رکورد مستقل؛ تاریخ/مدت واقعی، platform، URL و sortOrder؛ رکورد غیرمنتشر و هدف دیگر نمایش داده نشود؛ no-review empty state.
- [ ] RED URLهای javascript/data/file، credentials-in-url و host فریبنده رد؛ HTTPS/HTTP طبق سیاست explicit provider مجاز؛ URL فقط ذخیره و لینک شود، backend fetch/metadata/iframe انجام نشود.
- [ ] validation سروری، storage رابطه ای و metadata نسخه دار؛ تاریخ انتشار به تنهایی اثبات یک سال استفاده نیست و firstUseDate/usage duration باید منبع داشته باشد.
- [ ] slot مشخص بلافاصله زیر main product information/purchase summary اضافه شود؛ children انتهای ProductDetail جای آن نیست. CTA خارجی نام قابل فهم و rel مناسب داشته باشد.
- [ ] حداقل فرم مدیر/preview و کارت عمومی همراه stages واقعی، تاریخ و empty state تکمیل و integration سبز شود.

Gate: لینک خارجی معتبر و ترتیب درست، بدون میزبانی/استوری/رسانه ساختگی. تصاویر review کاربر با این رسانه تحریریه ای یکی نشود.

## Slice 5  نشان ها و تایید ادعا

**Files proposed:** `ratings/domain/badge-policy.ts`, `badge-policy.test.ts`, `ratings/application/trust-service.ts`, `ratings/infrastructure/trust-repository.ts`, `src/components/ratings/trust-badges.tsx` و حداقل فرم admin؛ Test `tests/integration/trust-verification.test.ts`.

**Interfaces:** `grantEditorialBadge(actor,target,type,evaluationId,reason)` و `verifyClaim(actor,target,claim,evidence,expiresAt)` مستقل؛ `getPublicTrust(target,now)` بدون evidenceRef خصوصی.

- [ ] RED: عدد بالا بدون تایید دستی => no grant؛ revoked/expired => no active badge؛ critical fail یا evidence absent => منع grant مربوط؛ claim ارگانیک فروشنده به تنهایی verified نباشد.
- [ ] RED برای impersonation الی، role removal، hidden evaluation و concurrent revoke/publish. شروط4.0/4.2/4.6 صرفاً پس از تصمیم005 به config مصوب تبدیل شوند.
- [ ] ذخیره claim/evidence/grant مستقل با actor/reason/date/expiry و audit؛ داده authenticity قدیمی بی شواهد به grant جدید ارتقا نیابد؛ publicDTO explicit whitelist.
- [ ] فرم مدیریت، توضیح معنای نشان و نمایش تاریخ/محدودیت ادعا؛ آزمون response عمومی فاقد مدرک، ایمیل و moderation note باشد.

Gate: تایید تراولی نه تایید کلی کیفیت است و نه نظر الی؛ دو مسیر واقعاً مستقل باشند.

## Slice 6  تکمیل مدیریت و تنظیمات نسخه دار

**Files proposed:** `src/app/fa/admin/evaluation-profiles/`, `reviews/`, `trust/`, `ranking/`؛ actionها با requireRole و permission مصوب؛ Modify dashboard و `ratings/application/*` فقط در مرزهای مرتبط؛ Test `tests/integration/review-admin.test.ts` و E2E `tests/e2e/rating-admin.spec.ts`.

**Interfaces:** `manageEvaluationProfile(actor,input,expectedVersion)`؛ `publishRankingConfig(actor,id,expectedVersion)` با preview و audit. هیچ فرم مستقیماً جدول را بدون service تغییر ندهد.

- [ ] RED مجموع وزن99/101، criterion duplicate، threshold نامعتبر، profile category/storefront ناسازگار و expired permission رد؛ ویرایش نسخه فعال تاریخچه را تغییر ندهد.
- [ ] CRUD نسخه پروفایل، معیارهای اجباری/غیرفعال و critical، صف moderation با pagination، evidence private، media stage و badge lifecycle تکمیل شود.
- [ ] دلیل رد/hidden لازم؛ bulk action فاقد مجوز/ورژن نتواند دور بزند؛ stale form خطای قابل فهم و داده قابل بازیابی بدهد.
- [ ] از صفحات حداقلی Slice2–5 استفاده شود؛ پنل موازی یا لاگ موازی ساخته نشود. browser flow فقط در محیط مجاز اجرا و screenshot واقعی ثبت شود.

Gate: مدیریت عملیاتی تمام قابلیت های ساخته شده؛ RBAC و audit در سرور نه فقط مخفی کردن دکمه.

## Slice 7  کارت و جزئیات و راهنمای انتخاب

**Files proposed:** Modify `src/components/products/product-card.tsx`, `product-detail.tsx`, `catalog-list.tsx`, `src/app/fa/souvenirs/`, `src/modules/seo/product-data.ts`; Create `src/app/fa/choosing-guide/page.tsx`, components/ratings summaries؛ Test component/domain tests و `tests/e2e/rating-journey.spec.ts`.

**Interfaces:** batch `getPublicRatingSummaries(targets)`؛ نتیجه Ready/Unavailable تفکیک شود. مسیر choosing-guide پیشنهادی است و باید پیش از تثبیت URL با ماتریس routes تطبیق یابد.

- [ ] RED empty => average null/متن «هنوز امتیازی ثبت نشده است»، نه0/5؛ منبع خراب => unavailable نه کاتالوگ خالی؛ round4.45 صرف نمایش و minRating روی مقدار واقعی.
- [ ] batch query بدون N+1؛ count رای با count نظر متنی یکی فرض نشود؛ عدم ورود Jeweli/Gallery در data و structured data؛ aggregateRating فقط داده منتشرشده واقعی.
- [ ] guide از داده پروفایل و config فعال بخواند؛ اختلاف rating/Eli/verified/ranking، sample-size، moderation، sponsored و تضاد منافع را صریح توضیح دهد؛ وزن های در draft نشان داده نشوند.
- [ ] UI مستقل فروشگاه ها، Vazirmatn، RTL، keyboard/focus، label و reduced-motion حفظ شود. خطا/loading/unrated/unavailable جدا باشند.
- [ ] browser/visual test در صورت تداوم محدودیت Unperformed ثبت شود و gate این slice باز بماند، نه اینکه unit جای آن بنشیند.

Gate: نمایش truthful و guide متصل به داده، نه کارت های نمونه با امتیاز/نظر ساختگی.

## Slice 8  مقایسه هم دسته

**Files proposed:** `ratings/application/comparison-service.ts`, `ratings/domain/comparison.ts`, `comparison.test.ts`, `src/components/products/comparison-picker.tsx`, `src/app/fa/compare/page.tsx`؛ Test `tests/integration/product-comparison.test.ts` و `tests/e2e/product-comparison.spec.ts`.

**Interfaces:** `getComparisonData(ids:string[],categoryId:string)` پس از تصمیم009؛ specs text آزاد با mapping دسته ای/واحد قابل قیاس تفسیر شود، نه صرف مشابه بودن عنوان.

- [ ] RED2/4 id یکتا مجاز؛1/5، duplicate، category متفاوت، storefront متفاوت، Jeweli، unpublished و هدف spoof رد؛ ویژگی غایب N/A نه0.
- [ ] query string محدود، whitelist و noindex/base canonical طبق route policy؛ هیچ route موازی cart/checkout ایجاد نشود.
- [ ] قیمت/موجودی از منبع سروری موجود؛ score کاربر/Eli، media stage، badge معتبر، ویژگی قابل قیاس و زمان اطلاعات نمایش داده شوند.
- [ ] انتخاب از listing، detail و guide متصل باشد؛ table موبایل دارای scroll/labels و keyboard؛ دسترسی LTR/RTL آزمایش شود.

Gate: هر سه ورودی به یک جریان واقعی2 تا4 محصول منتهی شود؛ داده ناقص ساختگی تکمیل نشود.

## Slice 9  رتبه بندی و فیلتر سروری

**Files proposed:** `ratings/domain/ranking.ts`, `ranking.test.ts`, `ratings/application/ranking-service.ts`, `ratings/infrastructure/ranking-repository.ts`; Modify `products/infrastructure/published.ts`, query parser و retail listings؛ Test `tests/integration/ranked-listing.test.ts`.

**Interfaces:** `getRankedListing(filters,sort,configVersion)`؛ `adjustRating({R,v,C,m})` بدون m ثابت production؛ خروجی raw rating/count جدا از internal quality score. همه پارامترها finite/محدود و دسته معتبر باشند.

- [ ] RED fixtures تست، نه تنظیم production: R5/v1/C3/m5 =>10/3؛ v0 با prior معتبر =>C؛ دسته بدون prior => unavailable صریح نه صفر؛ m نامعتبر reject. معیار تصمیم008 برای no-prior در نسخه config ثبت شود.
- [ ] RED highest raw average و most votes و newest/price/relevance جدا؛ tie پایدار؛ unrated آخر؛ hidden/rejected/deleted-user وارد نشوند؛ فیلتر دسته/شهر/استان هرگز به خاطر score نقض نشود.
- [ ] فهرست paginate در سرور و queryها bounded و sort whitelist؛ anti-N+1، ایندکس واقعی با EXPLAIN روی dataset آزمایشی تعریف شده بررسی شود. API p95 مهندسی500ms با دامنه بار/سخت افزار مستند، بدون ادعای SLA.
- [ ] normalization سیگنال غایب و personalization خاموش در config نسخه دار؛ هیچ وزن به معنی صفرسازی کیفیت داده ناموجود نباشد. تنظیم35/25/15/10/10/5 تا تایید پیشنهادی بماند.
- [ ] sponsored slot و برچسب جدا؛ پرداخت هیچ mean/quality/badge را تغییر ندهد. آزمون spoof client score، repeated filters و input boundary اجرا شود.
- [ ] ranking admin preview و UI filters به سرویس واقعی وصل شود؛ raw rating هرگز تحت تاثیر quality config بازنویسی نشود.

Gate: relevance، sample-size، فیلتر، performance و عدم دستکاری همراه config تاییدشده؛ نبود داده کالیبراسیون با عدد فرضی پنهان نشود.

## Slice 10  Release QA و راه بازگشت

**Files:** تکمیل `docs/runbooks/rating-review-ranking.md` و گزارش نسخه دار جدید در `docs/implementation/`؛ integration/operations/E2Eهای بالا و CI موجود.

- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run test:restore`, `npm run test:e2e`, `npm run build`؛ exit و نام شکست/skip/blocked ثبت شود. browser بدون مجوز اجرا نشود؛ نتیجه غیرقابل اجرا Pass نیست.
- [ ] fresh DB و upgrade از قبل migration، seed دوباره، snapshot ناشناس مجاز اگر موجود بود، داده قدیمی، rollback code و restore تمرین شود؛ عدم دسترسی snapshot به عنوان محدودیت گزارش شود.
- [ ] آزمون CSRF/origin مطابق چارچوب، IDOR، rate limit، XSS، URL injection، role، private evidence و privacy؛ کنترل بصری تمام journeyها در desktop/mobile و RTL/LTR.
- [ ] monitoring شمارش pending، خطاهای publish/rating/aggregate، latency query و rate limit بدون PII؛ هشدار و نقش مسئول تعریف شود.
- [ ] rollback عملیاتی: توقف write/public ranking با capability پیکربندی، حفظ داده و نسخه، deploy کد سازگار پیشین؛ حذف جدول راه rollback نیست. تغییر legacy visibility باید قبل از انتشار تایید شده باشد.
- [ ] راهنمای مدیر برای profile/version/moderation/claim/badge/media، Choosing Guide و contract API، migration IDs و test evidence تکمیل شود.
- [ ] تطبیق تک تک14 معیار §18 سند؛ اگر gate اجرا نشده یا decision باز است، کل قابلیت DONE/production-ready/Frozen اعلام نشود.

## ماتریس پذیرش نهایی

| معیار §18 | Task اصلی |
| --- | --- |
| ممیزی و برنامه پیش از کد | Slice0 |
| حفظ معماری/فناوری/مدل | Slice0–1 |
| دامنه مجاز و Jeweli/Gallery | Slice1/3/7/9 |
| raw score/count/unrated | Slice3/7/9 |
| معیار و امتیاز الی و evidence/date | Slice2 |
| دسته های مستقل و وزن100 | Slice1/2/6 |
| چهار عنوان و Verified مستقل | Slice5/6 |
| سه stage مستقل و جایگاه رسانه | Slice4 |
| توسعه پذیری آینده بدون story کامل | Slice1/4 |
| مقایسه2 تا4 از سه ورودی | Slice7/8 |
| ranking و sponsored شفاف | Slice9 |
| moderation و verification سروری و audit | Slice3/5/6 |
| migration/seed/rollback/security/performance | Slice1/9/10 |
| lint/type/unit/DB/E2E بدون شکست پذیرفته نشده | Slice10 |

## خودبازبینی و تحویل برای تایید

پوشش بخش های0 تا21 سند به taskها نگاشت شد.001/002/003/004/011/012/013/014 تایید شده اند؛005 تا010 باز هستند. زیرمجموعه مصوب1A/1B/1C/1D کالا اجرا شد؛ خدمات003/014 هنوز اجرا نشده اند. فایل ها و امضاهای باقی مانده Proposed هستند و relation map آنها پس از ADR تثبیت می شود. اجرای سیاست های باز بدون پاسخ مالک مجاز نیست. همه کارهای مستقل قابل ساخت در طرح آمده اند؛ فقط story/video hosting و موارد صریح خارج از دامنه ساخته نمی شوند.

روش پیشنهادی اجرای بعدی: inline/native، یک slice و تست/گزارش آن در هر نوبت؛ بدون عامل موازی مگر مالک درخواست کند. پس از تایید مبنا و سیاست ها، نخستین خروجی کدی Slice1 با تست migration خواهد بود، نه صفحه نمایشی.

## Change Log

- 0.1.6 / 2026-10-20: checkpoint1D جریان واقعی کالا، فرم های مالک/مدیر، نمایش عمومی و آمار batch و فیلتر/مرتب سازی خام؛ اصلاح دو سکشن هوم؛442 unit/155 integration، lint/tsc/build سبز، HTTP و حفظ64 جدول/222 ردیف.013 و003/014 ثبت شدند؛ خدمات، سیاست های005–010 و QA بصری/مستقل همچنان بازند.

- 0.1.5 / 2026-10-20: ثبت012 و checkpoint1C؛ export/delete نظرات و تاریخچه متنی در جریان موجود privacy، query عمومی هم snapshot، migration004 بدون تغییر داده preview، رفع آلودگی fixture آزمون،432 unit/144 integration/2 upgrade. فرم های reviews و build/E2E همچنان بازند.

- 0.1.4 / 2026-10-20: ثبت011 و checkpoint backend edit/history؛ رفع timezone با RED/GREEN، generate موفق،432 unit/137 integration/1 upgrade، اعمال002/003 روی preview با اجازه و تطبیق63 جدول/222 ردیف؛ UI/privacy و build/E2E هنوز تکمیل نشده اند.

- 0.1.3 / 2026-10-20:004 گزینه2 مصوب و خطاهای PENDING/سیاست edit فرضی اصلاح شد؛ checkpoint دیتابیس1A با432 unit،129 integration و1 upgrade سبز ثبت شد؛ قفل generate و عدم تکمیل service/UI آشکار است.

- 0.1.2 / 2026-10-20: نظر/امتیاز مستقل هر خرید تحویل شده در002 مصوب شد؛ Review Focus، تست قیود و مسیر migration اصلاح شدند. سیاست انتشار004 هنوز باز؛ بدون تغییر محصول یا دیتابیس.

- 0.1.1 / 2026-10-20: مبنای محلی مصوب و درخواست پرسش پیش از انتخاب سیاست تعیین نشده ثبت شد؛001 بسته و002 تا010 باز هستند. بدون تغییر کد یا دیتابیس.

- 0.1.0 / 2026-10-20: برنامه پیشنهادی وابسته به ممیزی؛ هیچ schema، migration، route یا مدل محصول ایجاد/ویرایش نشده و هیچ تصمیم باز Accepted ثبت نشده است.
