# Equipment visual fidelity refinement — 2026-12-02

final result: passed

## Scope
User reported material visual drift from the two approved generated images. This pass specifically corrects visual fidelity; the previous functional pass did not constrain composition tightly enough.

## Reference and normalized evidence
Approved source images: equipment-product-approved.png (1583×993), equipment-comparison-approved.png (1536×1024). Live product captured at exactly1583×993; comparison at1536×1024, scale1. Files .local/equipment-qa/product-fidelity-board.png and comparison-fidelity-board.png place approved source LEFT and current implementation RIGHT. Product board compares first viewport. Comparison board crops the source site header (106px) to compare the actual component fixture body at equal density; fixture now loads the actual Vazirmatn400/600/800 font and resets matching the app instead of browser default paragraph margins. Raw desktop/day/mobile captures remain in the same folder.

## Differences corrected
- Reduced outer gutters from the former narrow1200/1500px-centered composition to40px within1640px maximum.
- Condensed header heights while preserving the explicitly requested15px spaced main-site links.
- Constrained product hero top<190px and height<560px at approved desktop viewport. Source top158px/height520px; remaining header offset accounts for requested larger navigation.
- Matched product column proportions, enlarged macro details and Persian titles, connected lime lines/circles, angled image frames.
- Added source-matching olive backpack silhouette and transparent rocky foreground; retained real-product imagery for actual catalog data.
- Enlarged thumbnail gallery and added functional previous/next controls.
- Replaced oversized purchase notice block with compact actual status/price/action grid. Unavailable products retain a disabled action; no fake stock or checkout claims.
- Added real buyer summary to the title area; null/zero states are explicit.
- Moved description/editorial into working tabs and grouped the specification grid with real related products or honest category navigation; removed the original large standalone editorial block from the initial screen.
- Comparison now uses separated cards, only the first product has open technical detail imagery; representative seed-only navy/orange pack illustrations match the approved sample palette.
- Main table prioritizes actual technical specs in stable order, using explicit missing values only if none exist. Original ratings, warranties, price/availability and cart controls remain accessible in supplementary details.
- Condensed rows to approximately38px with turquoise metric icons, compact controls and a matching bottom band.
- Review finding fixed: differences filter now applies to supplementary rows too, and primary no-differences message explicitly refers to technical specifications.

## Data-dependent limitations
Current published catalog has one sample tent without technical specs or available purchase. It remains a tent with its actual price and availability. It cannot truthfully show the source backpack/three populated catalog selections, real ratings, variant choices or shipping promises. The three-product browser fixture exists only in tests (no published records or database writes), using the actual component with equivalent sample backpack content to assess composition. Related category thumbnails are category navigation, not fictional product offers. Remaining terrain/photographic variation and small gallery differences are P3 polish; no remaining P0/P1/P2 findings within the matched state.

## Verification
-25 tests passed across9 relevant unit suites.
-2 browser tests passed in42.2s after final product rating changes; real routes and isolated three-product comparison. Checks gallery/arrows/reset, tabs/keyboard, published ids/add/remove, invalid state, exact theme attributes, layout at320/390/768/1280, internal table scrolling, difference filtering including price vs identical category.
-TypeScript (no incremental writes), scoped ESLint and existing path diff checks passed.
-Independent review P2 resolved and confirmed.
-No database/checkout policy/deployment changes.
