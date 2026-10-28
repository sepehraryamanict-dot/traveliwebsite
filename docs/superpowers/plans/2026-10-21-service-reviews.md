# Service Reviews Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task after owner review. Steps use checkbox (`- [x]`) syntax for tracking. No parallel implementation agents; preserve existing worktree changes.

**Goal:** نظرات واقعی اقامتگاه، تور و تجربه با برچسب تجربه تاییدنشده، بدون تغییر معنای نظر خرید کالا.

**Architecture:** ServiceReview و ServiceReviewRevision مستقل در ماژول ratings، با هدف های FKدار و قراردادهای مشترک ورودی، فرم، throttle و privacy. ProductRating و سفارش ها حفظ شوند؛ اتصال هدف تابع انتشار واقعی هر حوزه است، نه polymorphic id بدون integrity.

**Tech Stack:** Next16.3.8،React19.3،TypeScript6،Prisma6.19.3،PostgreSQL18.4 محلی،Vitest5؛ dependency جدید لازم نیست. راهنمای Next نصب شده پیش از تغییر action/page خوانده شود.

**Spec:** `docs/superpowers/specs/2026-10-21-service-reviews-design.md` نسخه0.1.1، تایید مالک در2026-10-21 با «تایید است ادامه بده». Decision Log0.1.8،003/014/015 و تایید جزئیات طرح مبنا هستند.

نسخه برنامه0.1.2 / Local implementation verified — Release gates Open. مالک پس از ارائهٔ برنامه با «بله» اجرای inline/native را تایید کرد. شواهد واقعی در ledger همین برنامه و گزارش اجرای خدمات ثبت می‌شوند؛ checkbox باز به معنی تایید ضمنی یا Pass نیست. برنامه کلی2026-10-20-rating-review-ranking.md همچنان باز است؛ این برنامه فقط زیرمجموعه خدمات آن را دقیق می کند.

## Global Constraints

- هر کاربر/خدمت یک نظر قابل ویرایش؛ خریدهای مستقل کالا همچنان نظر مستقل دارند. نظرات کالا منتقل،حذف یا تبدیل نشوند.
- امتیاز صحیح1 تا5،body اختیاری حداکثر4000؛ انتشار فوری،hide مدیر بدون بازنشر کاربر،version و تاریخچه؛ برچسب دقیق «تجربهٔ تأییدنشده» همیشه برقرار.
- هیچ رزرو،حضور،نشان Verified Booking،امتیاز یا نظر ساختگی ایجاد نشود.005–010 و الگوریتم کیفیت/الی/مقایسه خارج این برنامه اند.
- اعتبار هدف،نقش و مالکیت فقط سمت سرور؛ FK و CHECK/unique و guard نوع در DB، نه فقط فرم. داده عمومی whitelist و escaped؛ تاریخچه خصوصی است.
- same-transaction privacy،عدم نشت body/سفارش/مدرک،رد کاربر حذف شده،بودجه مشترک20 تلاش/60ثانیه و قفل با ترتیب ثابت حفظ شوند.
- فقط DB موقت برای RED/GREEN و migration ابتدا. preview دقیقاً همان cluster قبلی؛ پیش از maintenance تطبیق و ثبت داده،بدون seed/reset. تغییر مشروع مالک نباید restore شود.
- GitHub مبنا نیست. commit/merge/push/production/Freeze بدون اجازه انجام نشود؛ مراحل commit مهارت عمداً با ثبت checkpoint جایگزین اند.
- browser/visual/review محدودشده دور زده نشوند؛ اجرا نشدن Pass نیست. شواهد قدیمی با آزمون این برنامه یکی نشوند.

## Review Focus

1. شناسه یکسان در دو نوع هدف یا review کالا/خدمات نباید به ویرایش/لینک اشتباه برسد — Tasks1/4.
2. تجربه با نسخه منتشرشده ولی بدون سفرنامه عمومی معتبر نباید نظر بپذیرد یا عمومی شود؛ والد همزمان withdrawn نشود — Task2.
3. انتشار/آرشیو/kind هدف همزمان با نوشتن، و کاربر همزمان حذف شده، نباید نظر نامعتبر منتشر کند — Tasks1–3.
4. متن ویرایشی HIDDEN نباید با refresh/cache به عمومی بازگردد؛ شمارش و میانگین هم snapshot باشند — Tasks2/4.
5. فرم مشترک نباید پس از موفقیت کاربر خدمات را به route نظر خرید بفرستد یا متن «این خرید» نشان دهد — Task4.

## قرارداد فایل ها و خروجی ها

- `domain/service-types.ts`: ServiceTarget={kind:'STAY'|'TOUR'|'EXPERIENCE';id:string}؛ ServiceReviewView={id,score,body,visibility,version,updatedAt,target}؛ PublicServiceReview={id,score,body,createdAt,trustLabel:'تجربهٔ تأییدنشده'}؛ ServicePublicView={status:'ready';summary:RatingSummary;reviews:PublicServiceReview[]}|{status:'unavailable'}. از RatingWriteInput و RatingSummary موجود استفاده شود.
- `infrastructure/service-targets.ts`: `readServiceTarget(tx:Prisma.TransactionClient,target:ServiceTarget,{lock:boolean}):Promise<{title:string;href:string}|null>`؛ قرارداد انتشار واقعی با validation مشترک،بدون React cache یا client خارج tx.
- `infrastructure/service-repository.ts`: ServiceReviewRepository با create(actorId,target,input)،edit(actorId,reviewId,input)،hide(actorId,reviewId,{expectedVersion,reason})،own(actorId,reviewId)،history(actorId,reviewId,{afterVersion?,limit?})،listOwn/adminQueue(actorId,{afterId?,limit?}) و publicView(target,{limit?}). create expectedVersion=0؛ edit/hide>=1. خطاهای امن موجود AUTH_REQUIRED/NOT_FOUND/FORBIDDEN/CONFLICT/RATE_LIMITED؛ خروجی خصوصی حاوی title/href مجاز است،عمومی بدون userId/notes.
- `infrastructure/write-budget.ts`: `consumeRatingWriteBudget(client,actorId,{clock?,writeLimit?,windowMs?}):Promise<void>`؛ مصرف در تراکنش جدا برای ثبت/ویرایش کالا و خدمات؛ نام جدول throttle موجود حفظ شود تا migration اضافی و reset بودجه رخ ندهد. hide فعلی همان رفتار موجود را نگه دارد.
- `infrastructure/service-privacy.ts`: `exportServiceReviewData(tx,userId)` و `redactServiceReviewText(tx,userId,requestId)`؛ caller همان قفل و تراکنش privacy فعلی.

### Task 1: قیود و تاریخچه خدمات بدون دستکاری کالا

**Files:** Modify `prisma/schema.prisma` و `vitest.restore.config.ts`؛ Create `prisma/migrations/202610210001_service_reviews/migration.sql`،`tests/integration/service-review-fixture.ts`،`tests/integration/service-review-schema.test.ts`،`tests/operations/service-review-migration.test.ts`.

**Interfaces:** مدل های ServiceReview/ServiceReviewRevision و backrelationهای User/Accommodation/Content/Narrative؛ سه FK nullable با exactly-one،unique(userId,هرهدف)،FK مدیر/مالک و نسخه یکتای review/version. ثبت اولیه تاریخچه را سرویس Task2 می سازد. fixture اهداف معتبر را با سرویس انتشار موجود بسازد؛ JSON ناقص وارد shared tests نشود.

- [x] RED: تست raw SQL با صفر/دو هدف،score0/6،body4001،FK ناموجود،تکرار همان user/هدف و تغییر user/هدف رد شود. سه هدف معتبر و user دیگر پذیرفته شوند؛ kind=tours/EXPERIENCE با trigger ثبت و تغییر kind هدف تضمین شود. دو نوع با id متنی یکسان مستقل بمانند.
- [x] Run `npx vitest run --config vitest.integration.config.ts tests/integration/service-review-schema.test.ts`؛ Expected RED به علت نبود مدل/جدول،علت setup جدا ثبت شود؛ قیود کسب وکار بعد از ایجاد باید سبز شوند.
- [x] migration افزایشی تراکنشی: CHECK score/version/body،visibility PUBLISHED/HIDDEN،createdAt/updatedAt UTC همسان قرارداد فعلی؛ trigger مالک/هدف ثابت و تاریخچه append-only با استثنای فقط body→null هنگام deleted owner+PENDING DELETE. حذف/بازنویسی تاریخچه و تغییر nontext رد شود. هیچ UPDATE داده قبلی هنگام deploy نباشد.
- [x] upgrade fixture از قبل migration جدید،شامل نظر خرید و تاریخچه واقعی: `expect(afterProductReviews).toEqual(beforeProductReviews)`؛ دو deploy پیاپی idempotent؛ ServiceReview ابتدا خالی. config restore آزمون جدید را واقعاً include کند.
- [x] Run targeted integration و `npx vitest run --config vitest.restore.config.ts tests/operations/service-review-migration.test.ts`؛ Expected PASS. generate در صورت قفل preview فقط با restart هماهنگ و همان DB؛ نه حذف DLL/cluster. checkpoint فایل/دستور/exit ثبت شود.

### Task 2: سرویس،هدف معتبر،عمومی و بودجه مشترک

**Files:** Create `src/modules/ratings/domain/service-types.ts`،`infrastructure/service-targets.ts`،`infrastructure/service-repository.ts`،`infrastructure/write-budget.ts`؛ Modify `infrastructure/repository.ts` و `runtime.ts`؛ Test `tests/integration/service-reviews.test.ts` و `tests/integration/service-target-publication.test.ts` (مسیرهای نسبی تحت src/modules/ratings).

**Consumes/Produces:** مدلTask1؛ امضاهای قرارداد بالا. runtime صادر کند `serviceReviews=new ServiceReviewRepository(db)`؛ publicView summary/list در یک snapshot،حد20 پیش فرض و حداکثر50؛ history پیش فرض20 حداکثر100،list/admin پیش فرض20 حداکثر50 با cursor معتبر.

- [x] RED: create برای هر سه نوع public،PUBLISHED فوری و برچسب دقیق؛ `expect(result.summary).toMatchObject({count:1,average:4})`. same-user same-target concurrent→یک موفق و CONFLICT؛ user دیگر رای مستقل؛ ناشناس/deleted،مقاله،JOURNEY،هدف جعلی/draft/withdrawn رد.
- [x] RED: experience valid با parent منتشرشده مجاز؛ پس از withdrawal والد،public reviews/count نمایش داده نشود و create رد شود. published draft جدید نباید نسخه عمومی فعلی را خراب کند. projection از validatorهای موجود استفاده کند،نه کپی ضعیف publishedAt.
- [x] RED: owner edit+history+CAS و hide با نقش تازه؛ nonowner NOT_FOUND؛ owner edit روی HIDDEN همان HIDDEN؛ refactor throttle ثابت کند10 write کالا+10 خدمات،write21 در همان60s RATE_LIMITED،بدون تغییر رفتار تست های کالا.
- [x] Run هر دو تست با integration config؛ Expected RED قبل از پیاده سازی. سپس حداقل قراردادها را اجرا کنید؛ role کاربر از DB و session قابل اعتماد،body خارج audit،بدون تغییر شرط خرید کالا.
- [x] publication race: کاربر lock سپس هدف FOR SHARE،برای تجربه والدهای موثر با ترتیب id ثابت؛ re-read در تراکنش و کنترل اعتبار تا commit. عمومی RepeatableRead یا SQL single-snapshot با اعتبار هدف،aggregate/list یکسان؛ هیچ lock write در public read. نتیجه race باید قابل خطی سازی باشد؛ انتشار پیش از withdrawal مجاز،پس از آن عمومی نیست.
- [x] Run دو فایل،تست های rating-submit/rating-edit-history/rating-actions و npm test؛ Expected PASS. خطای نوع،throttle یا snapshot با تغییر انتظار آزمون پنهان نشود؛ checkpoint ثبت شود.

### Task 3: اتصال privacy و رقابت حذف

**Files:** Create `src/modules/ratings/infrastructure/service-privacy.ts`؛ Modify `src/modules/privacy/service.ts`؛ Test `tests/integration/service-review-privacy.test.ts`.

**Interfaces:** EXPORT موجود فیلد جدید serviceReviews با whitelist تاریخچه خودش؛ export کالا حفظ شود. DELETE پس از deletedAt و پیش از تکمیل DELETE،redaction خدمات را در همان tx اجرا کند. خروجی redaction شمارش امن برای audit،نه body.

- [x] RED: export دو user؛ `expect(exportOfA.serviceReviews.map(x=>x.id)).toEqual([reviewA.id])`؛ متن/تاریخچه B غایب. پس از DELETE حسابA متن فعلی/تاریخچه null و visibility HIDDEN،عمومی/count خارج؛ مالی،نظرB و همه ستون های nontext revision ثابت.
- [x] RED: admin recorder حذف شده نباید نظر صاحب دیگری را redact کند؛ trigger بدون PENDING DELETE یا با request دیگر رد؛ create/edit/delete race پس از commit حذف،متن باقیمانده عمومی نداشته باشد.
- [x] Run `npx vitest run --config vitest.integration.config.ts tests/integration/service-review-privacy.test.ts`؛ Expected RED. پیاده سازی با توابع Task3؛ برای اجرای همزمان ابتدا قفل کاربر،سپس reviewها با ترتیب ثابت؛ user حذف شده edit/create ندارد.
- [x] Run فایل جدید و rating-privacy/privacy و همه integration؛ Expected PASS،بدون seed یا DELETE روی preview. backup deletion replay/restore-after-erasure هنوز gate جداست؛ checkpoint ثبت شود.

### Task 4: فرم واقعی و اتصال سه نوع صفحه،حساب و مدیر

**Files:** Create `src/app/fa/account/service-reviews/actions.ts`،`page.tsx`،`[id]/page.tsx` و `src/app/fa/admin/service-reviews/page.tsx`؛ Create `src/components/ratings/service-reviews.tsx`؛ Modify `review-form.tsx`،account page،admin layout،`src/app/fa/stays/[slug]/page.tsx`،`src/app/fa/tours/[slug]/page.tsx`،`src/components/narrative/public.tsx`. Test `tests/integration/service-review-actions.test.ts` و `src/components/ratings/service-reviews.test.tsx`.

**Interfaces:** server actions createServiceReview(target,prev,data)،editServiceReview(id,version,prev,data)،hideServiceReview(id,version,prev,data)→ReviewFormState. requireUser/requireRole و repo checks؛ هدف bound همچنان untrusted. ServiceReviews({target}) server component از own/public DTO می خواند؛ شناسه کاربر از فرم پذیرفته نشود.

- [x] RED: anonymous→login،فرم جعلی userId/visibility رد،owner ثبت/ویرایش واقعی،مدیر غیرمالک edit ممنوع ولی hide مجاز. فقط framework session/cache/navigation mock؛ DB واقعی بماند.
- [x] RED SSR/unit: هر نظر trustLabel،هیچ Verified Booking،body با `<script>` escaped؛unavailable/unrated جدا؛ تجربه بدون parent نامعتبر نظر عمومی نداشته باشد. فرم مشترک service context بدون «این خرید» و لینک موفقیت `/fa/account/service-reviews/[id]`؛ لینک کالای قدیمی همچنان `/fa/account/reviews/[id]` بماند.
- [x] parser/shared form را با props اختیاری context و reviewHref گسترش دهید؛ defaultهای خرید حفظ شوند. علت hide خصوصی و تاریخچه فقط مالک. public URL از projection معتبر،نه concat نوع ورودی آزاد؛ revalidate سه حوزه،account و admin برای create/edit/hide.
- [x] برای تجربه فقط kind=EXPERIENCE در NarrativeDetail،نه JOURNEY؛ بخش نظر در main موجود،هیرو/هدر/رنگ صفحات عوض نشود. حساب/مدیر فهرست و history bounded/cursor؛ خروج هدف از انتشار UI را به نمایش لینک ساختگی وا ندارد.
- [x] Run tests جدید،reviews.test.tsx و rating-actions و npm test؛ Expected PASS. browser/E2E بدون دسترسی مجاز اجرا نشود؛ SSR را تایید بصری ننامید. checkpoint ثبت شود.

### Task 5: تایید یکپارچه،اعمال لوکال و گزارش

**Files:** Update `docs/runbooks/rating-review-ranking.md`،این برنامه و ledger همین برنامه؛ Create `docs/implementation/2026-10-21-service-reviews-verification.fa.md`. هیچ cleanup/commit داده مالک انجام نشود.

**Consumes:** Tasks1–4 سبز؛ مستقل بودن نظرات خرید در upgrade،backend/UI/privacy اثبات شده. **Produces:** ماتریس شرط/شاهد/exit/محدودیت و مسیرهای واقعی قابل مشاهده،نه ادعای تکمیل کل ranking.

- [x] Run `npm run lint`،`npm run typecheck`،`npm test`،`npm run test:integration`،targeted migration upgrade با restore config،`npm run build`؛ Expected exit0 هرکدام؛ شکست/skip را جدا ثبت و رفع کنید. فرمان native PostgreSQL تست با TRAVELI_TEST_POSTGRES_BIN مجاز،نه preview DB.
- [x] حفظ preview: بررسی directory/port فعلی،ثبت baseline تازه در .local خصوصی بدون overwrite و بدون چاپ secret؛ اگر baseline تاریخی تغییر مشروع دارد آن را restore نکنید. فقط پس از آزمون migration و اجازه محیط موجود،Next لازم را متوقف،generate/deploy و همان Next/DB را دوباره اجرا کنید؛ no seed/reset. migration جدید نباید هیچ داده قدیمی را تغییر دهد؛ تطبیق ستون های قبلی پس از deploy.
- [x] smoke HTTP هوم،سه فهرست و جزئیات موجود،login guard حساب/مدیر؛ بدون ساخت نظر نمایشی روی preview. تست تغییر/حذف فقط DB موقت. browser-session/visual و بازبینی مستقل اگر محدودند Unperformed/Open؛ محدودیت را دور نزنید.
- [x] راهنمای مالک: ثبت،ویرایش،hide،برچسب و privacy؛ rollback کد سازگار با schema افزایشی روی clone مجاز،نه drop table یا حذف migration. نبود kill-switch اختصاصی/تمرین restore صریح بماند.
- [x] گزارش و Change Log با تعداد واقعی آزمون ها،همه فایل های تغییرکرده،موانع و بخش های005–010 باز؛ پروژه یا کل سامانه production-ready/Frozen اعلام نشود.

## کنترل سازگاری برنامه و تحویل

نگاشت spec: هدف/FK/history→Task1؛ eligibility/publication/throttle→Task2؛privacy→Task3؛صفحات/فرم/حساب/مدیر→Task4؛migration preview/QA/گزارش→Task5. همه امضاهای مصرف کننده بالا تعریف شده اند؛ target projection باید به Prisma.TransactionClient قابل استفاده باشد،نه reader کش شده یا متد دارای nested transaction. مدت زمان و درصد آمادگی تخمین زده نشده است.

طرح و این برنامه تایید شده‌اند؛ اجرای محلی در همان worktree ادامه دارد. Task1–5 محلی اجرا و با شواهد در گزارش2026-10-22 ثبت شده‌اند؛ تایید release یا Freeze صادر نشده است. مرور مستقل و browser/visual به دلیل محدودیت قبلی باز می‌مانند و از SSR استنتاج نمی‌شوند.

## Change Log

- 0.1.2 / 2026-10-22: ثبت اجرای مراحل محلی،174 integration/444 unit،upgrade،lint/typecheck/build،اعمال حفظ‌داده‌ای و HTTP؛ checkboxها اجرای بند و ثبت صریح محدودیت‌های آن را نشان می‌دهند،نه بسته‌شدن مرور مستقل/browser/restore.

- 0.1.1 / 2026-10-22: ثبت تایید صریح برنامه و ادامه اجرای inline؛ تفکیک وضعیت اجرای محلی از gateهای باز و حفظ مرزهای اختیار.

- 0.1.0 / 2026-10-21: برنامه پنج task آزمون محور بر اساس طرح تاییدشده،فایل ها/قراردادها/فرمان ها و gateهای حفظ داده؛ هیچ اجرای محصول یا آزمون جدید ادعا نشده است.
