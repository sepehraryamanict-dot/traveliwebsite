# Travel equipment visual QA — 2026-12-01

final result: passed

## Scope and evidence
Route: http://127.0.0.1:3000/fa/travel-shop on the existing official runtime. Reference: docs/implementation/travel-equipment-approved-reference.png (1632 × 964). Desktop screenshots: .local/equipment-qa/desktop-dark.png and desktop-light.png (1632 × 964, deviceScaleFactor 1). Mobile: viewport-320-dark.png, viewport-390-light.png and full-page captures of both themes at widths 320 and 390, height 844, scale 1.

## Visual comparison
Compared the approved reference and rendered desktop images together, then inspected mobile and detail regions. Preserved the RTL two-column hero, olive backpack, technical detail imagery, lime actions, charcoal with blue undertone (#111A20), and three illustrated collection cards. Day mode uses #F3F6FA with white cards and dark text. Typography is existing Vazirmatn, bold headline and consistent spacing. Image quality and transparency verified visually on both surfaces. Persian links and controls remain actual HTML. Detail copy and cards intentionally use category descriptions rather than fabricated numeric product specifications or certification claims. Existing catalog uses published data; its seeded product appearance is unchanged.

## Findings and fixes
- Dark logo was too low contrast: corrected logo treatment, re-captured.
- Desktop hero excess height delayed collection cards: reduced visual height and vertical padding, re-captured at reference dimensions.
- Next client category navigation changed URL but left select stale: remount the uncontrolled select by query category. Browser regression passes.
- A solitary menu button wrapped at 390px: established consistent two-row mobile header; checked fresh 320/390 screenshots.
- Legacy orange promotional CTA diverged from palette: scoped lime override applied.

No remaining P0/P1/P2 findings. P3: new hero art is intentionally a regenerated isolated product composition instead of the original rocky terrain; existing demo/catalog data remains unchanged. Next development indicator may appear in local captures and is not product UI.

## Verification
- Unit: 2 suites, 5 tests passed.
- Browser: 1 end-to-end test passed after final mobile CSS change (26.3 seconds). Checks both themes, local preference persistence after reload, category routes and selected filter value, CTA anchor, mobile overflow, menu open/Escape, and zero page errors.
- TypeScript: npx tsc --noEmit --incremental false passed.
- Scoped ESLint and git diff --check passed.
- Independent read-only code review: no important findings.

The in-app CUA service timed out. Verification used Playwright against the already-running official localhost server; no server or database was started, seeded or replaced. No deployment.


## Backpack detail refinement — 2026-12-01

final result: passed

Compared the reference four-card layout with fresh desktop-dark.png and desktop-light.png at 1632×964, then mobile 320/390 captures. Added four independent macro images with angled corners, lime connectors and Persian labels: آب‌گریز، سگک مقاوم، پشتی تنفس‌پذیر، جیب کمربند. Added Persian weight, durability and capacity with icons on the physical left of the backpack. Mobile specifications are a readable three-column row below the illustration. Caption identifies illustrative image/specification values. All images load; no overlap or horizontal overflow seen. Existing typography, colors and page content preserved.

Verification: 6 unit tests passed across 2 suites; equipment browser test passed in 12.3 seconds, including four detail cards, three specs, successful detail image loading, both themes and mobile layout. Scoped ESLint and TypeScript passed. No remaining P0/P1/P2 findings.
