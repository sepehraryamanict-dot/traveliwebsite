# staging مستقل محلی تراولی

نسخهٔ 1.0.0 — 2026-10-24 — فقط محیط محلی Windows؛ جایگزین زیرساخت تولید نیست.

## نشانی‌ها و تفکیک

- پیش‌نمایش قبلی: `http://127.0.0.1:3000/fa` با همان دیتابیس و دادهٔ قبلی.
- staging مستقل: `https://localhost:3443/fa`؛ برنامهٔ داخلی فقط روی `127.0.0.1:3100` و PostgreSQL مستقل فقط روی `127.0.0.1:5443`.
- خروجی production، env خصوصی، نشانگر فرایندها و log زیر `.local/staging/` است؛ این مسیر در Git نیست.
- محدودیت PostgreSQL native در مسیر Unicode ویندوز باعث شد داده و ابزارهای دیتابیس و گواهی در `%LOCALAPPDATA%/Traveli/staging-native/<hash-workspace>/` قرار بگیرند. hash این workspace فعلاً `5695d40784dab8aa` است. نشانگر `workspace-owner.json` باید دقیقاً به همین پروژه اشاره کند؛ اسکریپت پوشهٔ متعلق به پروژهٔ دیگر را تصاحب نمی‌کند.
- ابزار موجود PostgreSQL18.4 همراه پوشه‌های bin/lib/share به storage دائمی متعلق به staging کپی شده است. پاک‌شدن Temp نباید restart این محیط را از کار بیندازد. اگر برای نخستین bootstrap ابزار موجود نیست، مسیر توزیع تأییدشده را با `TRAVELI_STAGING_PG_SOURCE` معرفی کنید؛ نصب یا دانلود سراسری خودکار نداریم.

## فرمان‌ها

در ریشهٔ همین worktree، در PowerShell:

```powershell
npm run staging -- status
npm run staging -- start
npm run staging -- stop
npm run staging -- restart
```

فرمان `stop` فقط PID با زمان ساخت و خط فرمان ثبت‌شدهٔ همین staging را هدف می‌گیرد و داده را حفظ می‌کند. اشغال پورت، اختلاف owner یا PID بازیافتی باعث توقف امن می‌شود؛ فرآیند بیگانه کشته نمی‌شود. پس از ری‌استارت ویندوز `start` را اجرا کنید؛ هیچ Scheduled Task یا سرویس auto-start بدون تأیید مالک نصب نشده است.

راه‌اندازی نخست و build مستقل:

```powershell
npm run staging -- init
npm run staging -- build
npm run staging -- start
```

فقط برای دیتابیس تازهٔ staging و دادهٔ مصنوعی:

```powershell
npm run staging -- init --seed-synthetic
```

init روی محیط initialized، reset یا seed مجدد نمی‌کند. ایمیل fixture `staging-admin@example.test` و گذرواژهٔ تصادفی است؛ این fixture حساب واقعی الی نیست و مجوز نهایی نشان/ارزیابی ندارد. اسرار در خروجی status چاپ نمی‌شوند و نباید به Git اضافه شوند.

پس از تغییر schema، با حفظ داده‌ها و بدون seed مجدد از ترتیب زیر استفاده کنید. هر مرحله باید موفق شود تا مرحلهٔ بعد اجرا شود. بازسازی جستجو فقط دادهٔ مشتق‌شده را تغییر می‌دهد؛ از URL پیش‌نمایش برای تعمیر staging استفاده نکنید. build/typegen پیش‌نمایش، staging و E2E خروجی مستقل دارند.

```powershell
npm run staging -- backup
npm run staging -- stop
npm run staging -- migrate
npm run staging -- reindex
npm run staging -- build
npm run staging -- start
```

فرمان‌های lifecycle را هم‌زمان اجرا نکنید؛ این ابزار تک‌اپراتور محلی است و هنوز قفل بین‌فرایندی ندارد. پیش از migration به نسخهٔ قدیمی کد، سازگاری schema را بررسی کنید؛ rollback کد به معنی حذف جدول یا بازیابی خودکار دیتابیس نیست.

## HTTPS و معنی readiness

گواهی self-signed مختص localhost با عمر۳۰روز ساخته شده است. هیچ root certificate به trust store ویندوز اضافه نشده؛ مرورگر ممکن است اخطار اعتماد بدهد. این اخطار را با خاموش‌کردن سراسری اعتبارسنجی TLS دور نزنید. برای بررسی خط فرمان از گواهی اختصاصی همین محیط استفاده کنید:

```powershell
curl.exe --cacert "$env:LOCALAPPDATA/Traveli/staging-native/5695d40784dab8aa/localhost.crt" https://localhost:3443/api/health
```

- `/api/health`: باید200 باشد.
- صفحات عمومی مانند `/fa` و `/fa/jeweli`: باید200 باشند.
- `/api/ready`: فعلاً503، عمداً؛ external payment adapter واقعی هنوز متصل نیست. 503 این gate با خاموش‌بودن وب‌سایت یکی نیست.

برنامه با NODE_ENV=production و PAYMENT_PROVIDER=external اجرا می‌شود. ممنوعیت پرداخت local در production و الزام HTTPS کاهش داده نشده‌اند. این محیط به اینترنت bind نمی‌شود و proxy سادهٔ محلی آن برای edge عمومی، مقابله با حمله یا HA مناسب نیست.

## پشتیبان و تمرین بازیابی

```powershell
npm run staging -- backup
npm run staging -- restore-check
```

روش موجود cold physical است: فقط برنامه/دیتابیس staging موقتاً متوقف، دادهٔ خام کپی و همان محیط دوباره روشن می‌شود. `restore-check` آن کپی را در کلاستر جدا و پورت آزاد loopback بالا می‌آورد، تعداد و fingerprint همهٔ ردیف‌های جداول public را مقایسه و کلاستر آزمایشی را خاموش می‌کند. هیچ دیتابیس موجودی overwrite نمی‌شود. خروجی تمرین زیر native storage نگهداری می‌شود؛ backupها و cloneها خصوصی‌اند و خودکار حذف نمی‌شوند.

این شاهد بازیابی محلی هم‌نسخه است، نه logical export، PITR، RPO/RTO تولید یا بازیابی managed database. نسخهٔ PostgreSQL و هر دو storage root را همراه backup ثبت کنید. رازهای اتصال و کلید TLS را جداگانه و خصوصی نگه دارید.

## شواهد اجرای نخست

- production build مستقل موفق بود؛ خروجی `.local/staging/build`.
- HTTPS هوم، جوولی، health:200؛ readiness:503 مطابق gate واقعی.
- restart staging با ابزار دائمی موفق بود؛ preview روی3000 نیز200 ماند.
- cold restore مستقل:71جدول/164ردیف، hash دادهٔ منبع و مقصد یکسان. کلاستر بازیابی پس از آزمون متوقف و حفظ شد.
- fingerprint دادهٔ قبلی preview:66جدول/222ردیف بدون تغییر.
- گواهی سیستم، GitHub و production تغییر نکردند؛ مرور بصری و بار واقعی از این نتایج استنتاج نمی‌شود.

## Change Log

- 1.1.0: اضافه‌شدن migrate/reindex و ترتیب rollout بدون seed؛ ثبت خروجی مستقل E2E و محدودیت هم‌زمانی ابزار.
- 1.2.0: محافظ مسیر واقعی native و ancestorها، تشخیص PostgreSQL با PID/زمان شروع/executable/-D/پورت و تشخیص PID بازیافت‌شدهٔ برنامه؛ تمرین بازیابی نسخهٔ نهایی74جدول/173ردیف موفق. start رکورد کهنهٔ خود را کنار می‌گذارد ولی فرایند نامرتبط را متوقف نمی‌کند. probe HTTPS داخلی start و recovery خطاهای اولیهٔ backup هنوز دو بهبود کم‌اولویت باز هستند.
- 1.0.0: ثبت محیط مستقل، محدودیت Unicode، runtime دائمی، فرمان‌ها، HTTPS و تمرین بازیابی واقعی؛ بدون تأیید عرضه.
