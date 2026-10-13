# Catalog implementation evidence

The owner approved the catalog specification and seven-task Native plan on 2026-10-12. This file records task evidence; it is not a claim that the complete catalog or Release 1 is finished.

## Task 1 — product definition and relational schema

Implementation: shared Jeweli/Travel Shop types, strict create/edit validation and an additive seventh migration with ProductCategory, Product and immutable ProductRevision. Category/storefront and published-product/revision identity use compound foreign keys; product identity is immutable. Optional prices retain exact bigint minor units and configured currency. Client actors, fixture markers, publication fields and edit-time identity replacements are rejected.

TDD: the validation skeleton failed all 23 assertions before implementation; the real database preflight failed because Product did not exist. Validation then passed 23/23; the corrected schema test passed 5/5 against seven applied migrations. Duplicate raw SQL writes report structured SQLSTATE 23505/P2010, so tests assert that contract instead of unstable English error text.

An existing privacy test compared a global audit count while other workers could append events. The clean suite exposed 41→46; a controlled unrelated insertion reproduced 29→30. The test now compares the full existing audit rows and this request's records, permitting unrelated appends while still detecting deletion/modification or a new expiry event for the request. No privacy application behavior changed. The full integration suite subsequently passed 16/16.

Environment: the live demo's two Node processes held the root query_engine-windows DLL, so root Prisma generation could not replace it (EPERM). Independent system-temporary lockfile installs generated their own unlocked client. No live database migrations, seeds, process termination or preview reset were performed. Two unsuccessful clean runs are retained: the first exposed the raw-error assertion mismatch; the second exposed the audit-count test race.

Task 1 acceptance passed in a fresh lockfile install: Prisma generation, lint, Next type generation/typecheck, 63/63 unit tests, 16/16 real PostgreSQL tests, the seven-migration restore drill, 12/12 Edge browser tests and production build all exited 0. Snapshot: `C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-pQpV0P`; tested source SHA-256: `31c4e988edf6ad7dbe82d9d90e7b0a408aa5aba89d84440131c50da4bdc735ae`. Raw logs, failed attempts and JSON result: `evidence/2026-10-12-catalog-task1/`. Evidence documentation and plan checkboxes were updated after this run; executable inputs were unchanged.

The live `/fa/gallery` still returned 200 afterward. Existing dependency audit still reports eight high findings; no forced dependency changes were made. Remote CI and external deployment are unverified. Product public pages/media/management/publication services remain Tasks 2–6; simple product purchasing remains outside this catalog slice. This Task 1 gate does not certify restoration of populated product snapshots, which Task 7 will add after product seeds/services exist.

## Task 2 — transactional publication

Completed snapshot publication/CAS, Admin-only draft read/mutation service, category/public-media validation, audit/revision transactions, scoped public queries and publication observer wiring. Temporary non-persisting skeleton produced five assertion failures before implementation; the category parser likewise failed before implementing facets. Six real database publication tests now prove draft isolation (title/slug/category/price/media), concurrent edit winner, role denial, reference rejection, withdrawal and published-slug collision rollback. All 64 unit and 22 integration tests, lint and typecheck passed. Raw evidence: `evidence/2026-10-12-catalog-task2/`. Public routes/media provider/seed and manager UI remain later tasks; the full clean Task 1 build is not presented as verification of Task 2.

## Task 3 — public media and development fixtures

Deterministic allowlisted SVG media resolves only the published snapshot and public asset; withdrawal returns 404 with no-store. Stable fictional seed products use the real Admin publication workflow and preserve existing edits and revision counts. Production seeding rejects before writes. RED assertions were observed for missing fixtures and protected-key access. All 65 unit tests and 24 database tests passed; focused media tests passed again after replacing direct NODE_ENV assignment with Vitest stubEnv. Lint and typecheck passed. Logs: evidence/2026-10-13-catalog-task3/. Live database was not migrated.

## Task 4 — public catalogs

Jeweli and travel equipment listings now render published snapshots with category filters, ItemList schema, base canonical/noindex facets and exact integer Persian prices. Four focused SEO tests, lint/typecheck and two isolated Edge browser tests passed. Browser runtime uses official Next --webpack after Turbopack HMR panic and a start timeout; failed logs retained. Preview Jeweli returned HTTP 200 on port 3000 with a newly created development cluster; no previous cluster was reset. Evidence: evidence/2026-10-13-catalog-task4/. Detail routes and manager remain Tasks 5–6.

## Task 5 — details and sitemap

Published product details now render escaped text/specifications, optional exact prices/media/brand/warranty and Product JSON without Offers, ratings or stock promises. Both listing/detail URLs use immutable public slugs in sitemap. Five SEO units, eight publication/media database tests, four isolated Edge browser tests, lint and typecheck passed. Browser tests prove 404 for drafts/wrong storefront, loaded sample media, escaped malicious markup, metadata/media stability after draft edits, and immediate withdrawal from detail/media/sitemap. Corrected a test selector that also matched Next's development tools icon. Raw logs: evidence/2026-10-13-catalog-task5/.

## Task 6 — guarded product management

Admin-only list/editor and independently guarded Server Actions support both storefronts, validation with preserved fields, CAS conflict/reload, review/approval/publication and withdrawal from an edited draft. Guest pages redirect; members receive controlled forbidden pages, and replaying an Admin action returns FORBIDDEN with no product/revision changes. 75 units, six focused publication database tests, three isolated Edge browser tests, lint/typecheck passed. Browser RED exposed native form select resets after handled action errors; cancellation of native reset now preserves category/media and text. Failed selectors and mutation-completion race evidence remain in evidence/2026-10-13-catalog-task6/. Full clean acceptance and final review remain Task 7.
