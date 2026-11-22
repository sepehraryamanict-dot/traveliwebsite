# اصلاح لایه‌های متحرک اقامتگاه و خاموشی سوغات

نسخه1.0.0 — 2026-11-14 — اجرای درخواست مستقیم مالک

## مسئله و اصلاح
چراغ‌ها در تصویر اولیه نور ثبت‌شده داشتند و پوشش گرادیانی تنها مرکز بخشی از شیشه را می‌پوشاند. فایل کامل حالت خاموش، با ماسک موضعی وسیع برای هر چراغ، جایگزین شد. تمام صفحات شیشه و نور موضعی اطراف در همان قاب خاموش‌اند؛ فلز چراغ و بازتاب نور محیط طبیعی باقی می‌مانند. هاله مصنوعی CSS و تیرگی گرادیانی قبلی حذف شدند.

در اقامتگاه، لایه‌های قبلی کپی ماسک‌شده کل تصویر بودند و با برگ‌ها، بخشی از دیوارها نیز حرکت می‌کرد. اکنون ساختمان بدون آن دو درخت یک تصویر ثابت است و هر درخت برش شفاف جدا دارد. تاج و تنه انار جداگانه کلیپ می‌شوند؛ دامنه تنه±0.08 درجه و تاج منفی1.3 تا مثبت1.5 درجه است. درختچه منفی1 تا مثبت1.2 درجه حول پای تنه تاب می‌خورد. گلدان جلوی آن یک لایه ثابت برای پوشاندن بخش پشت گلدان است. پارالاکس ماوس ساختمان و فیگور حذف شد تا پا، سایه و کف جابه‌جایی نسبی نداشته باشند. ابرها و آب همچنان انیمیشن قبلی را دارند.

## فایل‌ها و منشأ
همه خروجی‌ها با Imagegen داخلی ساخته و فقط برای تبدیل فرمت و اندازه با Sharp پردازش شدند؛ ویرایش پیکسلی دستی یا Python استفاده نشد. تصاویر اصلی و نسخه‌های قبلی حذف نشدند.

ریشه تصاویر مولد: `C:/Users/weedo/.codex/generated_images/01a0ebbf-0ba4-79f3-8d6d-40062dbbae43/`.

| فایل مصرفی پروژه در public/images/home | PNG مولد | ابعاد | حجم بایت |
|---|---|---|---:|
|stay-courtyard-clean-v4.webp|exec-be96271f-6e5a-42b7-b0b4-66eedf9fe3db.png|1400×933|325054|
|stay-pomegranate-v1.webp|exec-69e9f33f-3f35-4d15-8023-1fa72ef845c9.png|1400×933|99426|
|stay-shrub-v1.webp|exec-e8103b4b-950d-46c4-85ca-fe6bf800d52d.png|512×768|127566|
|souvenir-lamps-off-v2.webp|exec-4d92a4db-8dff-4482-93a9-b7449b32341d.png|1448×1086|626032|

مرجع سه خروجی اول، فایل مصوب stay-courtyard-grounded-v3.webp و مرجع قاب خاموش، souvenir-bazaar-v1.webp بود. همه خروجی‌ها alpha دارند. تغییرات بازسازی بخش‌های پنهان پشت درخت‌ها محصول مولدند؛ ادعای بازسازی عکس مکان واقعی نیست.

## پرامپت‌های نهایی
همه با transparent_background=true و مرجع ذکرشده اجرا شدند.

### ساختمان بدون دو درخت
Precise object removal / animation clean plate. Return the EXACT SAME wide 3:2 canvas and framing as this approved illustration, with ALL architectural details, courtyard, pool, fountain, floor paving, existing long ground shadow at lower left, flowers, balcony pink bougainvillea and pots preserved. Remove ONLY TWO SPECIFIC TREES: (1) the large pomegranate tree on the LEFT from trunk base around x31%,y78% through crown x20-50%,y25-58%, including its trunk, branches, leaves and red fruits. (2) the small slender leafy tree on the RIGHT in front of the door and BEHIND the big terracotta red-flower pot, around x71-86%,y48-81%; remove its green crown, twigs and narrow trunk, but KEEP the separate large red-flower pot in front intact. Reconstruct the small patches of warm plaster wall, windows and courtyard seen behind these trees, naturally matching their surroundings. Do NOT remove the other potted plants, flowers, shrubs at the pool edge or foreground garden. Do NOT redesign the house, move camera, change tower, balcony, pool edges or floor, or add anything. Keep original isolated cutout silhouette and genuinely transparent empty background. Architecture must stay absolutely fixed for later independently animated tree cutouts. No text.

### برش انار
Background extraction, production animation sprite. Extract ONLY the LARGE POMEGRANATE TREE on the LEFT of this reference, including all of its red pomegranates, green/yellow leaves, fine branches, thick brown trunk and roots where it meets the ground. Output it on a TRUE TRANSPARENT 3:2 canvas retaining EXACT original canvas framing and position: tree crown extends approximately x20%-50% and y25%-58%; trunk ends around x31%,y78%. Keep its exact shape, scale, color and all existing branches and leaves; do not recenter, enlarge, crop or regenerate a different tree. Every other pixel must be transparent, including all gaps BETWEEN leaves/branches: NO wall, NO windows, NO roof, NO floor, NO pool, NO pots, NO small foreground plants, NO second tree, NO shadow patch or backdrop. Tree only. Particularly important that no architecture or beige wall pixels remain trapped in foliage gaps, since those would move in animation. Clean detailed alpha edges, fine naturally cut leaves. No text, no border, no checkerboard baked into file.

### برش درختچه
Extract the SMALL TREE at the RIGHT of this image: the slender brown-trunk leafy tree standing behind the large terracotta pot of red flowers, just left of the wooden front door. Make a tight isolated transparent-background sprite of ONLY THIS SMALL TREE, centered on a portrait canvas, with its original green-yellow leaves, narrow branching trunk and fine twigs. Preserve its illustrated style and shape, include entire trunk from leaf crown down to base. Remove every trace of house, walls, door, pots, red flowers, pool, floor, ground, and ALL background in gaps between leaves. True clean alpha cutout, crisp naturally antialiased edges, no vignette, NO AURA, NO COLORED GLOW, NO HAZE, NO BLURRED BACKDROP, no shadow under tree, no checkerboard. Only the tree with completely transparent empty pixels outside its exact silhouette. This is a separate movable 2D foliage layer for a website; absolutely no building pixels may move with it.

### قاب چراغ خاموش
Precise localized lighting edit, production animation OFF state. Return EXACTLY the same approved landscape 4:3 illustration, same framing and geometry, same real woman, face, open eyes, braid, clothing, all stalls, products, flowers and cutout silhouette. Change ONLY the FOUR HANGING LANTERNS so all four are fully SWITCHED OFF. Keep their metal/brass frames and physical glass, but every glass pane of each lantern, including the front, both sides, upper facets, lower facets and any bulb inside, must be unlit translucent smoky amber/brown glass with ordinary ambient daylight reflections, NO internal yellow/white emissive patches. Remove the entire warm emitted halo around all four lanterns and their localized glow on adjacent surfaces. The rest of scene keeps its original bright ambient daylight; do not darken the whole image. Lantern locations in unmirrored input: large textile-stall lantern around (40.1%,32.6%), small distant lantern around (69.8%,25.7%), large right ceramics-stall lantern around (91.7%,23.3%), small middle-stall lantern around (61.8%,32.6%). Other objects must be unchanged. Do not add or remove lanterns, shift image, repaint woman's face or replace her clothes. Preserve genuine transparent outside background, no colored glow outside cutout, no black matte or vignette. This is a complementary lamp-OFF frame to precisely align over the original lamp-ON frame in a masked web animation. No text or UI.

## زمان‌بندی و کنترل
برای چهار چراغ، دوره‌های16،20،23 و18 ثانیه با تأخیرهای مستقل حفظ می‌شوند. opacity قاب خاموش از15٪ تا40٪ دوره دقیقاً1 است؛ مدت کاملاً خاموش4،5،5.75 و4.5 ثانیه است. زمان محوشدن به این اعداد اضافه نیست. در reduced-motion چراغ‌ها روشن و درخت‌ها ثابت‌اند. کنترل توقف/ادامه و خروج از دید، هر چهار چراغ و تاج/تنه درخت‌ها را پوشش می‌دهد.

## شواهد کنترل
فرمان `.local/verify-scene-fixes.cjs` با Chrome نصب‌شده و عرض‌های320/390/768/1440 اجرا شد. قبل از تصویرگیری، بارگذاری همه تصاویر بررسی شد؛ تصویرگیری اولیه پیش از اتمام بارگذاری clean plate مبنای تأیید قرار نگرفت.

| عرض | پیکسل متفاوت درخت‌ها | تغییر دیوار ناحیه1 | تغییر دیوار ناحیه2 | حداکثر زاویه تنه |
|---|---:|---:|---:|---:|
|320|4469|0|0|0.08°|
|390|7029|0|0|0.08°|
|768|7624|0|0|0.08°|
|1440|34860|0|0|0.08°|

مقایسه با ثابت‌کردن سایر انیمیشن‌ها و آستانه مجموع اختلاف RGB بیشتر از15 انجام شد. نواحی کنترل دیوار در مختصات نسبی تصویر: x39٪y61٪w9٪h7٪ و x85٪y69٪w3.5٪h4٪. ثابت‌بودن این نواحی با حرکت برگ‌های مجاور تأیید شد؛ بررسی تمام پیکسل‌های نما ادعا نمی‌شود.

در هر چهار اندازه، روشنایی میانگین نمونه شیشه هر چهار چراغ در قاب خاموش کمتر از80٪ قاب روشن بود؛ قاب خاموش در opacity1 و نبود هاله جداگانه بررسی شد. در عرض390، خاموشی پیوسته واقعی3.1 ثانیه پس از شروع سکوی خاموشی مشاهده شد. توقف/ادامه، توقف خارج از دید، reduced-motion، نبود overflow افقی و خطای JS موفق بودند. صفحه پاسخ200 داشت. اسکرین‌شات‌های دسکتاپ و موبایل و دو انتهای حرکت درخت‌ها بصری بازبینی شدند. بازبین مستقل کد و تصاویر یافته مسدودکننده گزارش نکرد؛ بازبین آزمون‌ها را دوباره اجرا نکرد.

شواهد محلی: `.local/scene-fixes-verification.json`، `stay-separated-*-a/b.png`، `stay-separated-section-*.png` و `souvenir-lamps-*-on/off.png`. اسکریپت‌های بررسی قدیمی .local به نسخه‌های قبلی مربوط‌اند؛ مرجع این اصلاح verify-scene-fixes.cjs است.

ده آزمون Vitest مرتبط هوم/منتخب الی، `tsc --noEmit` و ESLint دو مؤلفه تغییرکرده موفق شدند. Safari و دستگاه فیزیکی بررسی نشده‌اند.

## Change Log
- 1.0.0: رفع اشکال واقعی با دارایی‌های مستقل، مکث خاموشی بیش از سه ثانیه، کنترل تصویری و ثبت منشأ؛ بدون تغییر داده‌های پروژه.
