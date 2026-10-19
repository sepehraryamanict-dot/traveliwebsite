# TRAVELI storefront identities — v0.2.0

Date: 2026-10-17. Status: locally implemented, not deployed, Not Frozen.

## Approved scope and affected contracts

The owner approved the short design in `TRAVELI-local-QA-and-storefront-identity-2026-10-17.md`: three independent storefront experiences inside one application. Jeweli: ivory/charcoal editorial gallery; Travel Shop: forest/orange practical catalog; Souvenirs: earth/terracotta destination storytelling. Brand names, account/cart/payment URLs, product publication and purchase policies remain unchanged. This implementation record does not replace canonical DOCX documents or approve unrelated open decisions.

Files affected: Persian layout, SiteFrame/brand configuration, scoped storefront stylesheet, catalog hero/guide, catalog list/cards, shared product detail, Souvenir listing/detail, and their tests. No database or API migration.

## Change Log

- v0.2.0: route-boundary-aware storefront shell; each collection and its detail routes now have local wordmark, menu, service links and footer. Public, account and admin routes keep the normal site shell. A small parent-brand bridge preserves return to TRAVELI.
- All storefronts retain shared account/cart/order URLs; search is scoped to the appropriate existing search kind. English retains full-document navigation to `/en/coming-soon`.
- Jeweli uses serif Latin typography, restrained geometry, ivory/charcoal palette and square product-image framing; Travel Shop uses forest/orange, functional category links and compact technical geometry; Souvenirs retains its destination/story identity and receives its own storefront shell.
- Catalog cards, detail media and controls receive scoped brand styles without recoloring product photography or changing purchase eligibility.
- Mobile local menu supports Escape, focus return and closes on navigation. Repeated introductory side summaries are hidden on mobile so the primary collection CTA and catalog remain closer; equivalent selection guidance stays below the catalog and category links remain in the local menu.
- Empty Souvenir catalog no longer shows unusable empty selectors. Invalid-query recovery remains available; populated catalogs retain their filters.
- Souvenir provenance moved inside the shared product main landmark. The old minor landmark finding is fixed with a regression test.
- Independent static review found a dark-surface focus-color defect. Browser reproduced outline=background rgb(32,58,48); corrected dark bridge and Travel hero focus to white. Browser verified outline rgb(255,255,255) and visible focus after correction.

## Evidence and limits

- Baseline 253 unit tests passed. Updated suite: 263 tests / 72 files passed. Shell tests cover list/detail route boundaries, preservation of main-site routes, shared account/cart and English links. Empty-state and main-landmark tests observed failing before implementation and passing afterward.
- Full lint and typecheck passed after correcting the English-link lint exception and test children syntax. Production build passed with build-only placeholder configuration, no production database connection.
- Chrome desktop inspection: Jeweli, Travel Shop and Souvenirs headers, heroes and local menus. Category navigation from Travel menu updates the correct filter. Account link leaves the storefront and redirects an anonymous visitor to the normal shared login page.
- Chrome 390×844: Souvenirs menu opens/closes; Escape restores toggle focus. Document clientWidth and scrollWidth both 375 on Souvenirs, Jeweli listing and Travel detail. No horizontal overflow in those checked states. Native screenshot evidence is in the parent workspace outputs/storefront-*-v2-2026-10-17.jpg.
- Existing catalog E2E assertion updated to check the new independent shell instead of the removed blanket store-unavailable banner; product sample labels and actual purchase controls remain. CLI E2E suite was not run in this pass; browser checks were performed using Chrome control. Do not claim full end-to-end or WCAG certification.
- Static review reported no additional critical issue. Dark-focus finding was fixed and verified in the browser; no independent re-review is claimed.

## Unchanged blockers

No real product photos or catalog data were supplied; existing sample media remains visibly labeled. Souvenir image upload/storage adapter is still absent. Real catalog/provenance, real payment and fulfilment, shipping/returns rules and the inherited Experience-link eligibility policy still need their own evidence. Visual completion is not real-sales readiness.

Development branch: codex/storefront-identities in the reused isolated worktree. Main release branch is not automatically merged or pushed by this change.
