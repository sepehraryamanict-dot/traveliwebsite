# راه‌اندازی دستی پیش‌نمایش فعلی تراولی

نسخه 1.0.0 — 2026-11-02. مخصوص همین رایانه و دیتابیس موجود؛ انتشار اینترنتی نیست.

۱. PowerShell را باز کنید و وارد پوشه نسخه کاری شوید:

```powershell
Set-Location -LiteralPath "C:\sepehr\Т Я Λ V 'Σ L i\Т Я Λ V 'Σ L i   Website\structure documents\code-worktrees\traveli website"
```

۲. وضعیت دیتابیس را ببینید:

```powershell
& "$env:LOCALAPPDATA/Temp/traveli-pg-native-18.4/bin/pg_ctl.exe" status -D "$env:LOCALAPPDATA/Temp/traveli-test-db/run-eOjp4Z"
```

فقط اگر `no server running` دیدید، اجرا کنید:

```powershell
& "$env:LOCALAPPDATA/Temp/traveli-pg-native-18.4/bin/pg_ctl.exe" start -D "$env:LOCALAPPDATA/Temp/traveli-test-db/run-eOjp4Z" -l "$env:LOCALAPPDATA/Temp/traveli-owner-manual.log" -o '-p 53987 -h 127.0.0.1' -w
```

اگر خطا داد، مرحله بعد را اجرا نکنید؛ متن خطا را برای بررسی نگه دارید. مسیر دیتابیس را عوض نکنید و seed/reset اجرا نکنید.

۳. بررسی کنید وب‌سرور از قبل روشن نباشد:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
```

اگر خروجی نداشت، راه‌انداز محلی موجود را اجرا کنید:

```powershell
node .local/start-protected-B-preview.mjs
```

این فایل خصوصیِ همین رایانه، همان دیتابیس، حساب الی و تنظیمات پرداخت آزمایشی را به Next می‌دهد. نام تاریخی B به معنای اجرای نسخه قدیمی کد نیست. فایل در Git ذخیره نمی‌شود؛ انتقال به رایانه دیگر نیازمند تنظیم مستقل محیط است. اطلاعات خصوصی آن را منتشر نکنید.

۴. پس از آماده‌شدن Next، در Chrome باز کنید:

<http://127.0.0.1:3000/fa>

بررسی پاسخ و خواندن خطای راه‌اندازی:

```powershell
(Invoke-WebRequest 'http://127.0.0.1:3000/fa' -TimeoutSec 120).StatusCode
Get-Content .local/preview-B-next-20261027.log -Tail 35
```

پاسخ مورد انتظار 200 است. اگر پورت اشغال بود، فرایند ناشناس را متوقف نکنید. برای راه‌اندازی مجددِ این پیش‌نمایش از `dev:local` و `scripts/start-preview.ps1` استفاده نکنید؛ آن‌ها ممکن است دیتابیس نمونه مستقل ایجاد کنند. بستن PowerShell لزوماً فرایند پس‌زمینه را متوقف نمی‌کند؛ پس از خاموش/روشن‌شدن ویندوز مراحل را تکرار کنید.

## Change Log

- 1.0.0: راهنمای اجرای دستی همان دیتابیس و راه‌انداز موجود، بررسی پورت و پاسخ HTTP؛ بدون درج اطلاعات ورود.
