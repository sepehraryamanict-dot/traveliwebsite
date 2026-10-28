# Four Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox syntax. User delegated technical decisions and requested continuation; do not re-open routine design/plan approval gates. No parallel implementers.

**Goal:** چهار صفحهٔ عملیاتی راهنما/محصول/مقایسه/سبد با backend واقعی و تایید منحصر به شخص الی.

**Architecture:** توسعه ratings با پروفایل نسخه‌دار و رکورد تحریریه،pointer انتشار و DTO امن؛ استفاده از Products/Commerce موجود. دو route عمومی جدید،پنل editorial و renderer سبد،بدون مدل موازی خرید.

**Tech Stack:** Next16/React19/TS6/Prisma6/Postgres18/Zod4/Vitest5؛ بدون dependency جدید.

**Spec:** docs/superpowers/specs/2026-10-24-four-pages-design.md و DOCX چهارصفحه با SHA ثبت‌شده در audit.

**Execution status 2026-10-24:** implementation Tasks1–5 و automated local verification درTask6 انجام شدند؛459unit،182integration،upgrade1،lint/typecheck/build سبز. کنترل بصری و پذیرش مستقل Open/Unperformed؛ELI_APPROVER_USER_ID واقعی و محتوای تأییدشده عمداً ساخته نشده‌اند. ریز شواهد و انحراف‌های فنی در گزارش فارسی1.0.0 و ledger هستند. چک‌لیست‌های زیر برنامهٔ پیش از اجرا را حفظ می‌کنند؛ وضعیت جاری از این بند/ledger خوانده شود، نه به معنی تایید تجاری تمام زیرگام‌ها.

## Global Constraints

- مالکیت نهایی الی با ELI_APPROVER_USER_ID دقیق و active user؛ Admin/SA bypass ندارند. نبود config=عدم انتشار،نه اعطای فرضی.
- محصول/خرید/سبد/checkout/ratings/privacy موجود حفظ؛20خط و quantity1–99؛انتشار فوری review مصوب تغییر نکند.
- وزن active100 صحیح درصد؛score1–5 نیم‌واحد؛null/N/A؛coverage80 قابل تنظیم؛snapshotimmutable؛critical نشان را محدود کند.
- compare2–4 exactcategory/storefront،published-only؛Jeweli/Galleryممنوع؛بدون m/وزن/claim/seedساختگی.
- record/profile drafts و evidence خصوصی از public جدا؛history/audit/CAS لازم.
- همهٔ تغییرات DB ابتدا موقت؛previewهمان run-eOjp4Z/53987،بدونseed/reset،حفظhash قبل/بعد. هیچpush/merge/release/Freeze تازه.
- render(browser)/independent restricted bypass ممنوع؛گزارش فارسی با شواهد/محدودیت واقعی.

## Review Focus

1. مدیر با نقشSuperAdmin،actorجعلی یا تغییرdraft نتواند امضای شخص الی را جعل کند.
2. تغییرprofile/draft/category یا withdraw evaluation،نشان قدیمی/امتیاز recalculated را بی‌صدا منتشر نکند.
3. evidence/private notes و اطلاعات خرید از guide/compare/public DTO یا لاگ نشت نکنند.
4. انتخاب مخلوط/تکراری/طولانی/archived و specهای بدون مقدار باعث افشای draft،0جعلی یا خرید نامجاز نشوند.
5. انتقال شرح محصول و اصلاح cart باعث حذف provenance،review،dirtyversion یا مرز مالی checkout نشود.

### Task 1: قراردادهای domain تحریریه و مقایسه

Files: Create src/modules/ratings/domain/editorial.ts و editorial.test.ts؛ src/modules/products/domain/comparison.ts و comparison.test.ts.

Interfaces: profileInput،evaluationInput،mediaInput،claimInput؛ scoreEvaluation(profile,scores)→{overall:number|null,coverage:number,publishable:boolean,badgeEligible:boolean}؛assertEli(actorId,configuredId)؛parseComparisonIds(value)→string[]؛assertComparable(products)؛adjustedRating(count,mean,priorMean,priorWeight) پارامترصریح،بدون فعال‌سازی.

- [ ] RED unit: وزن99/101/criteria تکراری رد؛weight active100؛score0/5.5/0.25رد؛80%publish،79%نه؛mandatorynullرد،N/A معتبر ازمخرج،criticalfail نشان false؛configخالی/Admin متفاوترد؛URLjavascript/credentialsرد؛ids0/1 برایpicker ولی>4/duplicate/ناهم‌دستهرد.
- [ ] Run npx vitest run فایل‌های فوق؛Expected missing implementation RED.
- [ ] حداقل توابع pure و schemaهای strict؛نوع‌های union profile/eval/media/claim و public DTO.
- [ ] همان تست‌ها + npm test→PASS؛checkpoint بدونcommitخودکار.

### Task 2: schema افزایشی و repository حاکمیت

Files: Modify prisma/schema.prisma؛ Create prisma/migrations/202610240001_product_editorial/migration.sql؛ src/modules/ratings/infrastructure/editorial-repository.ts و editorial-public.ts؛ runtime editorial مستقل از مرورگر؛tests/integration/editorial-governance.test.ts و tests/operations/editorial-migration.test.ts؛Modifyvitest.restore.config.ts.

Interfaces: EditorialRepository(client,{eliUserId?,clock?})؛saveProfile(actor,id|null,version,input)؛publishProfile(actor,id,version)؛saveRecord(actor,id|null,version,{productId,kind,definition})؛publishRecord(actor,id,version)؛archiveRecord؛adminRead/list؛publicProfiles/publicProducts(ids)→whitelist؛editorialPublic data برای guide/detail/compare.

- [ ] RED PostgreSQL: مدیرsaveمجاز ولی publishEval/Claimممنوع حتیSA؛Eliمجاز؛emptyconfigdeny؛staleCAS،wrongtarget/profile،FK/multi-kindidentity،immutablehistory؛withdraw و انقضا،draftبعدازpublish،privateevidenceغایبpublic.
- [ ] migration چهارجدولprofile/revision/record/revision،FK/index و pointer composite؛revision append-only،target/kind ثابت،state/check و uniqueversions؛هیچUPDATEدادهقدیمی.
- [ ] repo فعالuserlock→target/profile lockssorted→versioncheck→snapshot/audit؛حسابrolefresh؛publishclaimEliباprofile/evaluation معتبر؛archiveایدempotent مطابقversion.
- [ ] generateclient بعدSQLتست؛اگرDLLقفل هماهنگNextstop/restartهمانDB. Runfocused tests و upgradeپرشده تکرارdeploy→PASS.
- [ ] public DTOدرRepeatableRead وpublishedsnapshot؛profileتغییرکردهhistoryثابت؛ترکیبclaimباevaluationقدیمیپنهان؛بدونPII/evidence.

### Task 3: read قرارداد مقایسه و راهنما

Files: src/modules/products/application/comparison.ts؛tests/integration/product-comparison.test.ts؛domain/publiceditorial types task2.

Interfaces (technical adjustment during execution): ComparisonReader.read(ids)→{status,items,candidates}؛items شاملPublicProduct+availability+rating+editorial DTO،حد4؛candidateحد24. Storefront/category از snapshot اولین محصول انتخابی تعیین می‌شوند؛انتخاب اولیه از24محصول اخیر یا لینک مقایسهٔ هر محصول در catalog/detail است. پارامتر آزاد دسته و جدولselection ساخته نشد؛سازگاری servervalidated است.

- [ ] RED2/4samecategoryready؛1picker؛invalid/archived/differentstorefront/categorysafe؛unknownfieldsثبت‌نشده؛evidenceغایب؛batchratings/availability؛عدمتحمیلروایتبهretail.
- [ ] serverqueriesbounded/validateIDsقبلSQL،reuse publishedsnapshots/availabilities/productRatings؛unmapped spec keys بدونحدس.
- [ ] focused DB tests + کلintegration→PASS.

### Task 4: پنل اجرایی و مجوز نهایی الی

Files: src/app/fa/admin/editorial/{actions.ts,page.tsx,[id]/page.tsx,profiles/page.tsx,profiles/[id]/page.tsx}؛components/ratings/editorial-form.tsx؛modules/ratings/domain/editorial-form-state.ts؛adminlayoutlink؛.env.example comment؛tests/integration/editorial-actions.test.ts.

Interfaces: action save/publish/archive→{status,code?,id?,version?}؛requireUser سمتسرور،repoبرایrole/identityدوباره؛form فقطفیلدهایقرارداد،هیچactor/approver/scoreکلیclient.

- [ ] RED action forgery/anonymous/managerpublishdenied/Eli-only؛schemaJSONbad/staleerror؛publicدرخواستمحرمانهضبطنشود.
- [ ] فرم‌هایواقعیprofile و recordنوعی،editorJSONschemaدارباhelpفارسی؛private evidence صرفاًAdmin/Eli؛EliIDبدونconfigنمایشخطایروشن،هیچassignخودکار.
- [ ] تستفوکوس+lint/typecheck/unit→PASS؛دستوراستخراجuseridحسابالیبعداًبدونافشایcredentialمستندشود.

### Task 5: چهار صفحه و سفر کاربر

Files: Create src/app/fa/choosing-guide/page.tsx،compare/page.tsx؛components/ratings/product-editorial.tsx؛components/products/comparison-view.tsx؛components/commerce/cart-view.tsx؛Modifyproduct-detail/card/catalog-list/souvenir-catalog ودوproductroute،cart/page،public/storefooterlinks،SEO/sitemap؛testsunitSSRچهارصفحه.

Interfaces: ProductDetail editorial?:ReactNode پسخلاصهخرید؛CompareEntry hrefquery؛ComparisonView serverdata/pickerGET؛CartView({cart}) بدوندسترسیsession/DB برایSSR،pageguardفعلیحفظ.

- [ ] REDSSR تجربهالیپیشازتوضیحات؛Jeweliبدونratingcompare؛جدول2/4باregisterednot0،queryremove وpicker؛guideتعاريف/profilepublished؛cartempty/noCTA وunknownsubtotal/READYgate و لینکسوغات.
- [ ] پیادهRTL/tokens/Vazirmatn،guideمتنواقعی/noinventedgrant؛روابطdetail→guide→compare→product→cart→checkoutحفظ؛CTAخریدهمانAddCartForm/servereligibility.
- [ ] تستSSR+کلunit+lint/typecheck→PASS؛اسنادمرجعاصلیویرایش‌نشوند.

### Task 6: آزمون نهایی،preview و گزارش فارسی

Files: docs/implementation/2026-10-24-four-pages-verification.fa.md؛docs/runbooks/editorial-owner-guide.fa.md؛همینبرنامه/ledger؛browser-previewدرصورتتغییرlog.

- [ ] کلunit/integration/upgrade/lint/typecheck/build؛خروجی واقعی و شکست‌ها ثبت/رفع؛browser/visual/independentدرصورتمنعOpen/Unperformed.
- [ ] previewbaselineتازه/همانcluster،migrationآزموده وpreservationbeforeafter؛نهseed/حسابالیفرضی. identityconfigتوسطمالک/اپراتوروقتیuseridواقعیمشخصشد؛نبودآنpublicationایمنبسته.
- [ ] HTTPguide/compare/catalog/detail/cartguest/adminguest؛همهچهارrouteواقعی؛fixturebusinessفقطDBموقت.
- [ ] گزارشفارسیشاملsourceSHA/filelist/decisions/tests/rollback/محدودیت‌ها؛عدمproduction/Frozen؛بدونpushتازه.

## Self review

§7guide→Task3/5؛§8product→1/2/4/5؛§9compare→1/3/5؛§10cart→5/6؛§11–13governance→1/2/4؛§14security→تمامتست‌ها؛§16QA→6. وزن/claimواقعی وپیکربندیidentityتولیدنهseedشوندنهبهتصمیممصوبجعلیتبدیل. برنامهتعویضدادهقدیمییاproviderproductionندارد.
