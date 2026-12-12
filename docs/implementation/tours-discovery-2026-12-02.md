# Tours discovery verification — 2026-12-02

Official active checkout and preview: traveli website, http://127.0.0.1:3000/fa/tours.

Frozen hero: exec-45cf8bc4-7aee-431e-a419-7607fc9d0007.png, the image before the rejected final edit. Copied unchanged to public/images/tours/hero-frozen-2026-12-02.png. Source/destination SHA256 match. No generation, crop, color adjustment or compositing. Its embedded visual CTA is covered by the accessible hero link; mobile adds a readable live CTA without modifying the image.

Approved sections: hero, search/categories, featured, upcoming, travel styles, destinations, festivals/events, complete directory, participation FAQ. Existing partner sections preserved. Six full-width linked banners contain no images: last-minute, short-trips, seasonal, offroad-camping, international-festivals, glamping.

Collection matching is currently conservative keyword matching of published program descriptions with future scheduled departures; last-minute is never inferred from date proximity. International festivals require event category and explicit international wording. No new commerce/data entry or campaign management schema. Featured currently means latest published upcoming programs, pending editorial selection functionality.

Validation: 6 focused collection/directory tests passed; typecheck passed; changed-file ESLint passed. Chrome visual inspection of desktop hero and search, 390px mobile layout, hero image loaded, no horizontal overflow, six banners with zero image elements, last-minute link opened correct collection with honest empty state. Viewport override reset. Existing unrelated whitespace issue in photo-pages.test.ts is outside this patch.

Current published inventory includes one undated sample tour and no upcoming schedules; discovery sections therefore show honest empty states instead of invented cards. Follow-up: design each campaign image individually, then add real published programs.

## Approved campaign assets and live QA

Added unchanged approved images: offroad-camping-approved-v1.png (exec-ac9fef14), international-holi-approved-v1.png (exec-129a7273), seasonal-ski-approved-v1.png (exec-143e6532), last-minute-airplane-v1.png (exec-bcd97126). All image banners use the existing 90%-width responsive treatment with complete, uncropped 3:1 artwork and mobile live CTA.

### Holi / international festivals check
Desktop visual inspection passed; image loaded at natural width 2172, banner displayed 1217.7 x 405.9px. Click opened /fa/tours/collections/international-festivals and corresponding heading. Mobile 390px inspection passed: image loaded, CTA visible, no horizontal overflow.

### Offroad / camping check
Desktop visual inspection passed; approved latest image loaded at natural width 2172, same responsive dimensions. Click opened /fa/tours/collections/offroad-camping and corresponding heading. Mobile 390px inspection passed: image loaded, CTA visible, no horizontal overflow. Viewport override reset. Focused ESLint passed.

## Glamping implementation — 2026-12-03

Owner approved the original seated pose with softly blurred foreground flowers. Built-in image_gen removed only the baked-in wordmark, Persian title, subtitle and pink button; source exec-619fd99c, clean result exec-3de76761. Clean asset: public/images/tours/glamping-approved-clean-v1.png. The title, subtitle, wordmark and CTA are now actual HTML in TourCampaign. Card remains in its approved position after the complete program directory and before the FAQ. Mobile uses a portrait crop of the scene above the live copy.

### Glamping live display check

Chrome on official port 3000: desktop screenshot checked, image loaded at natural width 2172; DOM contains live title and description. At 390px the text and pink CTA are readable and there is no horizontal overflow (document width 375). CTA click reached /fa/tours/collections/glamping and displayed its heading. Viewport reset and preview returned to the card. Component ESLint and CSS diff whitespace check passed.

### Short-trip live display check

Approved two-leg golden retriever artwork is installed as short-trips-golden-approved-v1.png. The complete banner and baked-in wording were visibly checked on the actual page; image loaded at 2172 x 724. Click reached the short-trips collection.
