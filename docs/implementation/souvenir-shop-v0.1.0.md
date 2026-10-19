# Souvenir Shop — v0.1.0

Updated: 2026-10-17. Status: local implementation, Not Frozen, not ready for real sales.

## Authority and affected documents

Based on approved 2026-10-16 souvenir design and plan in the parent document workspace and TRAVELI INTEGRATED SOURCE v1.4. Affected implementation contracts: storefront/data model, publication, editorial form, public catalog/detail, discovery and commerce eligibility. Canonical DOCX sources and Decision Log were not overwritten. No open product decision was marked approved.

## Change Log

- v0.1.0: SOUVENIR_SHOP storefront; two forward-only migrations; structured destination, maker, origin story, production method, kind and authenticity evidence.
- Provenance is included in immutable publication snapshots; draft edits remain private. Incomplete food labeling may be saved as draft, not published. VERIFIED authenticity requires an evidence note and editorial review.
- Administrator forms, collection/category filters and Persian field errors support Souvenir.
- `/fa/souvenirs` and `/fa/souvenirs/[slug]`, destination/category filtering, metadata, structured data, navigation, home entry, search and sitemap added.
- Independent earth/forest/rust visual identity; responsive typography-led hero, honest empty catalog. No invented products, suppliers or authenticity claims.
- Shared commerce accepts Souvenir snapshots without relaxing stock, currency, publication, experience-link or production sample guards. No new payment provider.

## Operator steps

1. Back up the intended database and use normal release controls: `npm run db:generate`, `npm run db:migrate`. No production migration was run here.
2. Provision initial categories: `npm run catalog:categories -- config/souvenir-categories.json`. Local development seed also provisions them; no Souvenir sample products are seeded.
3. At `/fa/admin/products`, select سوغات, record actual product/provenance, review, approve and publish.
4. Record stock and satisfy existing commerce rules. A published Experience must link to the product for Add to cart eligibility. Publication itself does not require this link; purchase currently does.
5. Supply licensed product imagery and a real catalog media upload/storage adapter: existing `media.ts` accepts only earlier-store sample keys, so no Souvenir image can yet be assigned. This implementation does not claim otherwise.
6. Verify actual catalog evidence, food labels, shipping/returns and real payment/fulfilment operations before enabling real sales.

## Evidence

- 253 unit tests, 70 files passed on 2026-10-17.
- Product-publication and inventory/cart integration: 15/15 passed; all 14 migrations applied on disposable PostgreSQL (2026-10-16).
- New filter/form/commerce tests cover malformed filters, retained values, trusted storefront, production sample and zero-stock guards. Old commerce validator failed the Souvenir eligibility assertion before being extended; assertion then passed.
- Detail tests cover missing/unpublished lookup boundary and rendering of food/provenance/unverified status. They are not a live sale or real checkout test.
- Desktop 1440×1000 and mobile 390×844 inspected in browser; mobile width and scrollWidth both 375px. Invalid destination recovery and empty catalog displayed. Screenshots are in parent outputs/souvenir-desktop-2026-10-16.jpg and souvenir-mobile-2026-10-16.jpg.
- Fresh independent static review: no Critical/Important findings. Deferred Minor: provenance section is outside the shared ProductDetail main landmark; consolidate landmarks in a later accessibility polish pass.
- Final verification 2026-10-17: typecheck and full lint exited 0; production build passed with build-only placeholder AUTH_SECRET/APP_URL/DATABASE_URL. First build without AUTH_SECRET correctly refused configuration; no production secret or database was used.
- Browser reattachment on 2026-10-17 was blocked by tool URL policy; no workaround attempted. Visual evidence above is from the successful 2026-10-16 session, not a claimed new browser run.

## Implementation rulings

- Manual isolated worktree because document workspace is not website Git root; original checkout untouched. Cost: manual worktree lifecycle.
- Cross-store category regression belongs in existing configured integration suite, not unconfigured new test paths. Cost: task-one evidence is unit-level; database evidence is task two.
- VERIFIED requires recorded evidence; food may be incomplete only in drafts. Cost: verification depends on administrator review, not automatic authenticity certification.
- Optional TRAVELI_TEST_POSTGRES_BIN and temporary test data root work around Windows PostgreSQL Unicode executable/data path failures. Production configuration unchanged; local tests need short-path binaries here.
- Filtering is a pure domain function over published snapshots; no redundant database wrapper added. Cost: the catalog still loads the published collection, like existing stores, rather than database pagination.

Readiness remains limited by real content, licensed media/upload adapter and operational commerce evidence. No readiness percentage or Freeze is declared.
