# Home and public navigation — v0.3.0

Date: 2026-10-17. Base: 6e69a34. Branch: codex/home-navigation-redesign.

## Approved scope / affected documents and code

User selected option 1 overall, with hero and hero-button placement from option 2. Affected: public homepage, public navigation/footer, scoped home stylesheet, root stylesheet imports, package manifest/lock, new component tests and this change log. Original Source DOCX files are not overwritten. Storefront identity v0.2.0 remains in force.

## Change log

- Replaced homepage presentation with approved hybrid: landscape hero, discovery anchor plus gallery CTA, two live editorial entries, and three genuine store gateways.
- Added responsive grouped navigation and footer using existing routes. Disclosure menus support Escape, focus return, route-sensitive visibility, outside-click and focus-leave dismissal.
- Kept English entry pointing at /en/coming-soon. No new unsupported commerce, social network or policy routes.
- Homepage editorial entries read published content; empty sources use honest category introductions. Removed home-only gallery preview cards from this composition; canonical gallery functionality remains available through hero and navigation.
- Added self-hosted Vazirmatn (OFL-1.1) and Phosphor icons (MIT). Font styles scope to public home/header/footer, preserving independent storefront presentation.
- Added seven generated conceptual assets under public/images/home, compressed to WebP (approximately 774 KB total before responsive image optimization). Hero is preloaded; supporting photos are lazy-loaded. No screenshot is used as an interface background.

## Asset provenance

Generated for this project on 2026-10-17, not stock documentary photographs: alpine-lake hero with traveler on right and text-safe left; lake/traveler and desert editorial portraits; pendant, backpack and ceramic/basket store concepts; pale cyan decorative mountain landscape. Corresponding generation outputs are preserved in ../../outputs as home-hero-concept, home-editorial-lake, home-editorial-desert, home-store-jeweli, home-store-gear, home-store-souvenirs and home-store-landscape, suffixed -2026-10-17.png.

Visible captions and alt text distinguish conceptual imagery from actual content/product photographs. No inventory or factual travel claims were inferred from images.

## Verification

See project-root design-qa.md for references, browser captures, comparison history, responsive menu checks and limitations. 265 unit tests, TypeScript, lint and production build passed. No database/schema changes, production deployment or new local merge performed for v0.3.0.
