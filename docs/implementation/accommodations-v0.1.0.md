# TRAVELI — Accommodation directory v0.1.0

Date: 2026-10-18. Delivery scope: local informational directory and editorial management, not commercial booking or production deployment.

## Authority and source coverage

Source: `C:/sepehr/Т Я Λ V 'Σ L i/DOCS/صفحه اقامتگاه‌ها.docx`, TRV-PRD-ACC-001 v0.1.0. Original DOCX unchanged. Owner approved the discovery/CMS technical design, then the implementation plan in chat. Owner explicitly requires direct booking in a future phase; it is not cancelled or considered delivered here.

Implementation specification: `docs/superpowers/specs/2026-10-18-accommodation-discovery-design.md`. Execution plan: `docs/superpowers/plans/2026-10-18-accommodation-discovery.md`.

## Delivered

- `/fa/stays`: full-width conceptual hero with overlaid text/actions, all five types, URL-based search/destination/capacity/amenities filters, deterministic sorting and server pagination (12/page).
- `/fa/stays/[slug]`: published-only details, sourced facts, facilities, policies, official grading only with evidence, real related links and truthful missing-information states.
- `/fa/admin/stays` and `/fa/admin/stays/[id]`: authorized create/edit/review/approve/publish/archive, explicit publication requirements, version conflicts, revision snapshots and transactional audit events.
- `/api/stays/[id]/media/[mediaId]`: snapshot-linked public accommodation media only, no arbitrary key or remote fetch, fixed raster MIME allowlist, no-store and no-sniff headers.
- Dedicated public header disclosure (all plus hotel/boutique-hotel/eco-lodge/villa/camp), footer link, dashboard and admin navigation entry.
- Homepage section immediately before Jeweli. Final order: equipment → souvenirs → gallery → accommodations → Jeweli. Home keeps the shared Traveli palette.
- Canonical base metadata, filtered noindex, published-only sitemap, factual ItemList without prices/offers/reviews.

## Data and migration

Additive migration: `prisma/migrations/202610180001_accommodation_directory/migration.sql` adds Accommodation and AccommodationRevision plus author relations. The publication pointer has a composite same-record foreign key. Draft JSON and published searchable projection are separate; edits cannot change live title, filters, sorting or media before republishing.

No Product/SKU, cart, stock, payment or membership data was repurposed. No accommodation seed or fictional production inventory was added.

The verified preview uses a **disposable local PostgreSQL database**, created by the existing `scripts/dev-local.ts` workflow. Preview restart does not represent production persistence or production migration approval. No owner database was migrated, reset or deleted.

## Media provisioning and limitations

Hero asset: `public/images/home/hero-stays.webp`, 2172×724, generated with the built-in image-generation tool on 2026-10-18. Fictional Persian courtyard lodge, disclosed as temporary/conceptual on screen. It is never substituted for an actual property's photo.

Property media adapter reads provisioned files from `.local/accommodation-media`, outside the publicly served directory. Register a public MediaAsset whose storage key is `stays/<safe-name>.webp`, `.png` or `.jpg`; MIME must match the extension. Supply the file and its rights metadata before publication. Traversal/unsupported keys, symlinks/outside-root files and files above 10 MiB are rejected. This is not a new upload interface or a production CDN.

Management includes ordinary labeled fields; ordered media metadata and related references use documented JSON fields for internal editors. No external supplier account or credential is required.

## Acceptance evidence

| Criterion | Evidence |
| --- | --- |
| ACC-01 routes/metadata/404 | Route unit tests; real Chrome page; HTTP unknown/archived detail verified 404. Filtered canonical/noindex tested. |
| ACC-02 filters/types/pagination | Domain cases plus PostgreSQL integration across all types, q/destination/capacity/multiple amenities and name sorting; bounded page queries. Chrome q/type form submission produced URL state and honest no-results. |
| ACC-03 no fictional listings | Empty preview collection shown before QA and after QA archival; no accommodation seeds added. |
| ACC-04 editorial workflow | Integration authorization, stale/concurrent write, snapshot and audit tests. Chrome create → review → approve → publish → edit draft → archive completed. Live title stayed unchanged after draft edit. |
| ACC-05 media | Integration checks linked valid provider, private/revoked/foreign/unlinked identifiers and withdrawal. Test provider substitutes binary storage only; it does not claim a supplier/CDN or upload test. |
| ACC-06 sourced optional facts | Domain grading/rights/date/coordinates validation and rendering tests; private source/rights/grade evidence excluded. Related news withdrawal and experience-parent withdrawal tested. |
| ACC-07 navigation/responsive | Header disclosure and Escape/focus; mobile 390px hero/menu/filter checks. Home section order observed from rendered DOM. Centered home logo regression measured 42.68px offset before correction, 0px afterward, without horizontal overflow. |
| ACC-08 regression/build | Unit suite 318 passing, integration suite 89 passing. Typecheck and production build successful. ESLint completed after correcting the test-only children-prop error. Two media-route tests additionally verify actual Response bytes/status/cache/MIME/security headers against a substituted storage boundary. Final command logs below. |

Local logs: `.local/accommodation-delivery-unit.log`, `accommodation-final-integration.log`, `accommodation-delivery-type.log`, `accommodation-delivery-lint.log`, `accommodation-delivery-build.log`. Browser captures: `.local/stays-desktop.png`, `.local/stays-mobile.png` (local QA artifacts, not property photographs).

Independent read-only review found one Important issue: NUL in q could reach PostgreSQL. Three regression assertions failed first; shared text validation now rejects it, and malformed filters return without a database query. No second review or production test was claimed.

The reviewer did not independently assess pixels/focus, production deployment or rerun all suites. Executor performed actual Chrome layout/focus checks and ran the suites; production deployment remains unverified and out of scope.

## Change log and implementation adjustments

- v0.1.0: first managed directory, migration, routes, media boundary, navigation and home integration.
- Added explicit NUL rejection in all free-text fields and query q after independent review; invalid text cannot reach PostgreSQL.
- Scoped loading to the discovery page's Suspense boundary instead of segment-level `loading.tsx`. A segment-level boundary had streamed archived-detail responses as HTTP 200 despite rendering a 404 UI; the narrower boundary preserves discovery loading and gives missing details actual HTTP 404.
- Expanded unit test discovery to `.test.{ts,tsx}` so JSX-based tests execute.
- Rechecked related experiences against their currently public parent journey to avoid links to withdrawn public content.
- Kept home grid columns symmetric and reduced navigation text at compact desktop widths; home menu switches to mobile at 1320px after adding the sixth main item.
- Temporary QA record `qa-stay-ui-20261018` was visibly marked non-real, created only in the disposable preview and archived after testing (version 6). It is not present in the public collection and remains recoverable in that temporary CMS.

## Git handoff

Worktree: `code-worktrees/souvenir-shop`, branch `codex/home-navigation-redesign`. Feature commits are local. No push, merge or production deployment performed.

The home/header/footer files already contained earlier user-approved uncommitted UI work. Accommodation changes in those overlapping files are present and tested locally, but those entire files were not swept into a feature commit. Before merging, preserve/package the existing approved UI changes together with this integration; do not assume the accommodation commits alone contain the full local home/header result.

## Required future phase — direct booking

Before enabling booking, approve and implement provider/internal reservation ownership, supplier contracts, room/rate plans, date-based inventory/locking, sourced currency/tax/price validity, checkout/payment, confirmations, cancellations/refunds and booking-specific privacy/access controls. The directory's immutable accommodation ID can be referenced by that future domain; no placeholder booking database or fake confirmation flow was introduced.

Current collection is ready for editors to enter **real, verified accommodation information**. This is not a claim that booking, production rollout, the historical document audit or project Freeze criteria are complete.
