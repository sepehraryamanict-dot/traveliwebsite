# Social responsibility page QA — 2026-12-08

Implemented the owner-approved vertical page, reused the six approved home images, connected the menu after Contact and all six home CTAs, and prepared a public-contact email draft chooser (no database registration or donation collection).

## Passed checks
- Focused unit tests: 20 passed (page structure, fragments, image references, home destinations, menu order, email/fallback and sponsor role).
- TypeScript: tsc --noEmit passed.
- Fresh independent review: no actionable issues.
- Visual review: hero, cleanup, sponsor and join layout; mobile hero/join at 390px. Temporary viewport reset afterward.
- Five browser checks passed: home rightward pinned journey and vertical release, home-to-page links, reduced-motion home layout, page menu/anchors/images, sponsor email draft encoding.

## Full suite findings outside this change
651 tests: 647 passed, 4 failed. Their underlying product/storefront files were already modified before this task and are not changed by this feature:
- src/components/navigation/site-frame.test.ts — uses a local storefront shell at /fa/souvenirs/test without replacing shared account/cart URLs (unexpected shared-navigation marker).
- src/components/products/catalog-hero.test.ts — gives souvenirs a temporary hero and guide action (expected obsolete hero-souvenirs.webp).
- src/components/products/four-pages.test.tsx — editorial follows purchase before description; Jeweli does not inherit retail comparison (existing product editorial order).
- src/components/products/four-pages.test.tsx — comparison is shareable, shows unassessed honestly and purchase only for server eligible item (expected obsolete overflow-x-auto class).

Programs/reports/field stories are honest empty states pending real records. Sponsor photography is deferred as approved; its complete content layout is present. No rejected image is used.

## Final browser result
All six browser checks passed (five on the full run, the final narrow-screen/reduced-motion/FAQ check passed on targeted rerun after correcting its test locator). Checks cover 390px, 768px and 1440px, native FAQ keyboard behavior, home scroll release, menu order, all images/anchors and sponsor draft encoding. No email was opened or sent.

## Approved sponsor image 07 — installed 2026-12-08
The owner approved sponsors-07-v1.png. Archived the source and approval manifest in social-responsibility-assets, converted it to lossless WebP with alpha, and installed /images/home/fanclub/7.webp in #sponsors. This supersedes the earlier photography deferral. Image and text remain separate; support categories span the row below on desktop and form two columns on mobile.

Validation: both scoped test files passed (5 tests). Live visual inspection confirmed the approved cutout loaded on white without stretching or clipping, desktop image/text columns, mobile stacking, and no horizontal overflow at either size. The temporary viewport override was reset. No email sent and no deployment performed.
