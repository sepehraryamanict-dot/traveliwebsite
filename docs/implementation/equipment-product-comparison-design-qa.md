# Equipment product and comparison QA — 2026-12-02

final result: passed

## Approved references and scope
- Product: docs/implementation/equipment-product-approved.png (1583×993).
- Comparison: docs/implementation/equipment-comparison-approved.png (1536×1024).
- Official existing runtime: http://127.0.0.1:3000/fa/travel-shop/sample-tent and /fa/compare.
- Desktop captures at 1632×1024, scale 1; product source assessed proportionally in first-screen region. Full-page captures preserve downstream editorial content. Responsive evidence at 1280, 768, 390 and 320 in both themes.

## Evidence
.local/equipment-qa/product-desktop-dark.png, product-desktop-light.png; compare-desktop-dark.png, compare-desktop-light.png; product/compare-<width>-<theme>.png. Three-item isolated component evidence: compare-three-product-fixture-dark.png and compare-three-product-fixture-mobile.png. This fixture renders the actual component with test-only framework adapters; it does not publish or store products.

## Visual findings and fixes
Compared source and rendered evidence. Preserved technical two-column product scene, four macro cards with lime leaders, white headings, turquoise information controls, gallery and tabs. Header navigation is 15px with 18px gaps and existing website utility/menu/theme/language controls. Site primary and rounded outlined controls are reused. Day/night surfaces and text contrast are scoped to these equipment pages.

- Single selected comparison card stretched macro images: capped shared compact scene width, corrected single-column table sizing.
- Mobile single selection was mostly offscreen: removed unnecessary table minimum for one item and narrowed criterion column. Multi-item tables retain internal horizontal scroll and mobile sticky criteria.
- Theme captures could precede hydration: browser checks now await the actual theme attribute.
- Compact macro view lacked a return action: added explicit return button, verified open/reset.
- Empty comparison filtered out souvenir entry: restored all storefront candidates at entry, retains same-store/category validation once selected.
- Decorative switch layer intercepted native pointer uncheck: disabled pointer interception on decorative span, verified switching on and off in three-product browser fixture.

Typography, spacing, color tokens, image loading/quality and Persian content reviewed on desktop and mobile. No remaining P0/P1/P2 findings. P3: the four-column data table intentionally scrolls on narrow screens; the existing Next development indicator can appear in captures.

## Real catalog constraints
Current published equipment catalog contains one sample tent, rather than the three backpacks shown in the design mock. The live routes use its actual title, body, price, missing specifications and unavailable purchase state. No sample values, fake ratings, shipping promises or invented stock were introduced. Seed illustration photos are labeled; real product images are never replaced by conceptual macros. Published products remain required to populate comparison columns. The existing backend remains authoritative for purchase and comparison eligibility.

## Verification
- 18 unit tests passed in 7 suites (media/spec fidelity, detail slots, comparison rows and entry, published ids, legacy detail and domain validation).
- 2 browser tests passed in 19.8s after final changes: real product gallery/tabs, header, compare candidate add/remove and invalid state, dark/day, 320/390/768/1280 layouts, three-item difference switch, compact gallery return and internal table scrolling. No real test catalog or database writes.
- npx tsc --noEmit --incremental false: passed.
- Scoped ESLint and git diff --check: passed.
- Independent code review: initial two P2 findings fixed and re-reviewed; no remaining important findings.

No deployment, database migration, seeding, server replacement or unrelated workspace changes performed.
