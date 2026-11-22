# Home souvenir approved visual implementation

**Goal:** Implement the owner-approved mirrored souvenir scene, copy on the right, with local blink, independently timed lamps, and tassel movement.
**Basis:** Owner approval of exec-c8b2611a-4eab-48a2-9e1d-4914fda5adb1.png and explicit approval of all three motion effects. Original approved cutout: exec-bb3d3c87-93ee-4833-aee3-97738450333f.png. The mockup is a composition reference; heading and CTA remain actual accessible HTML.
**Architecture:** Server component HomeSouvenirs composed inside the existing HomeGearScene client boundary, adding a souvenir variant. CSS mirrors the artwork only. Local eye overlay from generated closed-eye reference; image-aligned lamp overlays and masked tassel image. No animation dependency, database change or other section redesign.
**Stack:** Next.js/React, next/image, CSS animations, existing IntersectionObserver and pause control.

## Files / responsibilities
- src/components/home/home-souvenirs.tsx: semantic section, approved copy, destination CTA, artwork and decorative effects.
- src/app/home-souvenirs.css: explicit RTL grid, mirrored artwork, motion and responsive styling.
- src/components/home/home-gear-scene.tsx: extend variant union and scene class only; existing gear/stay behavior remains.
- src/components/home/traveli-home.tsx and src/app/layout.tsx: connect component and scoped stylesheet.
- public/images/home/souvenir-bazaar-v1.webp, souvenir-blink-v1.webp: versioned assets, derived by format conversion from approved/generator sources, never overwrite sources.
- .local/verify-souvenir-motion.cjs: browser verification and local screenshots/results, ignored artifacts.
- docs/implementation/traveli-visual-guide.fa.md: provenance, change log and actual verification outcomes.

## Execution
- [x] Capture baseline: existing generic section had no approved scene/motion (source inspection).
- [x] Convert approved original and closed-eye edit to WebP; validate alpha and matching dimensions. Inspect eye alignment.
- [x] Implement component, scoped CSS and integration. Copy: «سوغات»، «یادگاری‌هایی از مقصد، فرهنگ و دست‌های سازنده.»، «کشف سوغات» → /fa/souvenirs. Do not add unsupported product claims.
- [x] Run relevant six home tests, TypeScript and ESLint.
- [x] Chrome at 320/390/768/1440: page 200, assets loaded, no horizontal overflow/JS errors, physical left artwork and right copy on desktop, artwork before copy on mobile, CTA target works.
- [x] Verify real blink open/closed pixel differences; independent lamp intensities and tassel motion; pause/resume, offscreen pause, reduced-motion static open eyes. Check keyboard focus and 44px motion control.
- [x] Visually inspect desktop/mobile and eye closeups, correct discrepancies, record evidence and deliver local link.

## Outcome
Verification: .local/souvenir-motion-verification.json; provenance/report: docs/implementation/home-souvenirs-visual-motion.fa.md. Focused independent review found no blockers. Browser lamp frame test initially selected element animations without pseudo-element descendants, yielding zero differences; corrected verifier to getAnimations({subtree:true}), then all three isolated pixel checks passed in four widths. No product-code workaround was needed for that test error. Local preview and the existing database were started; no migration/reset. Unrelated uncommitted changes retained.

## Constraints / review focus
- Preserve exact photographic identity/clothing outside eye mask; do not animate entire figure or market.
- No flashing/strobe: gradual, irregular lamp dim/bright phases with independent cycles.
- Whole artwork mirrors together; text/controls never mirror. No manual image rewriting.
- All motion controlled by existing pause and visibility state; reduced motion disables effects.
- Final product photography and other homepage sections remain outside this task. Physical mobile/Safari availability must not be claimed.
