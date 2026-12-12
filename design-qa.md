# Gallery design QA — 2026-11-23

final result: passed

## Scope and evidence
- Route: http://127.0.0.1:3000/fa/gallery, official existing preview/database.
- Source visual truth: C:/Users/weedo/.codex/generated_images/01a20314-bd2c-7311-8a96-02003940a7bd/exec-55e197fa-b2eb-4a30-a5e4-f35d4b241fb4.png (1199 × 1312).
- Browser-rendered implementation: .local/gallery-redesign/desktop.png (1440 × 2652, full page), .local/gallery-redesign/mobile.png (390px wide, full page).
- CSS viewport: 1440 × 1000 and 390 × 844; deviceScaleFactor 1. Desktop image normalized to 1199px width and cropped to the source's 1312px upper-page region for comparison. Existing catalog/footer below approved scope remain functional.
- Permanent full-view comparison: docs/implementation/gallery-approved-2026-11-23/comparison.webp (source left, implementation right).
- Focused comparisons: comparison-hero.webp and comparison-selected.webp in the same directory.
- In-app browser control could not initialize because of the local sandbox helper failure. Verification used installed Edge via Playwright against the same port 3000 instance. A Codex browser-panel open request was queued; its visibility is not used as verification evidence.

## Five fidelity surfaces
- Typography: established Vazirmatn family, RTL text, cream-on-navy hero and navy-on-white selections. Mockup's generated calligraphic letterforms are intentionally replaced by the real site's readable typeface. Caption/title scale adjusted in final comparison.
- Layout: three photographic panels plus right editorial column, search relocated left of horizontal taxonomy strip, access controls above enlarged Eli vignette, white selected section and landscape 1.4-ratio cards. No horizontal page overflow at widths 320, 390, 700, 768, 1024, 1199, 1200, 1440 or 1920.
- Colors: dark Russian blue #0b1d30, warm ivory #faf0df and pure white #fff. Bottom transparent-black gradients reach 91% black; upper imagery remains clear. Sun orb removed/subdued and dusk image softened.
- Imagery: optimized portrait coast/desert/Caspian covers, mirrored real-photo-derived Eli vignette, high-resolution mosque/ibex selections and existing lake cover. No broken images after loading/decoding. Photographic covers are editorial discovery artwork, not unauthorized protected-media previews.
- Copy: exact selected heading منتخب شما; canonical Persian taxonomy and approved Public/Exclusive/VIP access labels. Fabricated counts, locations and prices from the mockup are not asserted. Editorial cards lead to related real catalog results; purchases use existing offer/detail routes.

## Comparison and fix history
1. Initial capture: panoramic/thumbnail covers were soft in tall hero columns; selected thumbnails also lacked desktop detail. Replaced coast/desert/forest and two selected images with optimized, individually inspected images. Recaptured and compared both full view and focused crops.
2. Independent review found a misleading selected Public tier on the all-level route. Added a regression that failed, then limited selected styling/aria-current to the actual explicit filter. Retested; all 47 related unit tests pass.
3. Narrow desktop header and sidebar type needed refinement. Scoped masthead geometry at 1200–1400px and responsive heading sizes adjusted. Mobile menu, category scrolling and viewport containment verified after edits.
4. Final captures: approved visual hierarchy retained; no actionable P0/P1/P2 findings remain. Source artwork/captions vary intentionally where production metadata is absent, and the legacy catalog remains below the approved section.

## Functional verification
- 47 unit tests across gallery query/page/hero and shared navigation: passed.
- Typecheck (Next route type generation and TypeScript): passed.
- Scoped ESLint: passed.
- 2 Playwright scenarios: desktop discovery/search/access and mobile navigation/layout: passed.
- Search preserves access/category, matches public title/preview only; repeated search params fail closed.
- Horizontal arrow scrolling and keyboard focus reveal offscreen categories.
- Empty-state recovery, access changes, mobile submenu and Escape behavior exercised.
- Anonymous VIP and Exclusive media requests return 403. Locked previews never receive their protected media URLs.
- No application JavaScript errors. One pre-existing /favicon.ico 404 is outside this page's scope (P3).

## Follow-up polish
- Optional site-wide favicon repair.
- Real curated photography/offers can replace editorial discovery covers as published content becomes available.


## Travel equipment day/night — 2026-12-01

final result: passed

Scoped report: [travel-equipment-design-qa](docs/implementation/travel-equipment-design-qa.md). Desktop dark/day and mobile 320/390 compared; 5 unit tests and browser scenario passed, TypeScript and lint passed. Existing sections above preserved.


## Backpack detail refinement — 2026-12-01

final result: passed

Compared the reference four-card layout with fresh desktop-dark.png and desktop-light.png at 1632×964, then mobile 320/390 captures. Added four independent macro images with angled corners, lime connectors and Persian labels: آب‌گریز، سگک مقاوم، پشتی تنفس‌پذیر، جیب کمربند. Added Persian weight, durability and capacity with icons on the physical left of the backpack. Mobile specifications are a readable three-column row below the illustration. Caption identifies illustrative image/specification values. All images load; no overlap or horizontal overflow seen. Existing typography, colors and page content preserved.

Verification: 6 unit tests passed across 2 suites; equipment browser test passed in 12.3 seconds, including four detail cards, three specs, successful detail image loading, both themes and mobile layout. Scoped ESLint and TypeScript passed. No remaining P0/P1/P2 findings.


## Product and comparison — 2026-12-02

final result: passed

Report: [equipment-product-comparison-design-qa](docs/implementation/equipment-product-comparison-design-qa.md). Approved source hierarchy, enlarged spaced navigation and approved controls implemented. Desktop and both themes at 320/390/768/1280 verified. 18 unit tests, 2 browser tests, TypeScript and scoped lint passed. Real catalog currently has one sample tent; three-item component state verified separately without database writes.


## Equipment fidelity refinement — 2026-12-02

final result: passed

Supersedes the earlier permissive visual assessment. See [visual fidelity refinement](docs/implementation/equipment-visual-fidelity-2026-12-02.md) and normalized source/current comparison boards. Product composition, technical cards, gallery, lower band and comparison density refined.25 unit tests,2 browser tests, TypeScript and lint passed; real catalog constraints documented.
