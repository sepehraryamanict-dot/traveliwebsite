# Home Navigation and Storefront Taxonomy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the approved home header, complete hierarchical Travel Shop categories and independently managed Jeweli Collections with real public filtering.

**Architecture:** Extend the existing category provisioning and published-product projection; do not replace them. Add a small collection aggregate with draft membership and immutable published revisions, reusing the existing editorial workflow and authorization. Keep navigation configuration separate from database access and preserve storefront shells.

**Tech Stack:** Existing Next.js 16.3.8, React 19, TypeScript, Prisma 6.19.3/PostgreSQL, Zod, Vitest; no new dependency.

**Spec:** `docs/superpowers/specs/2026-10-19-storefront-taxonomy-design.md` (owner-approved 2026-10-19).

**Status:** Owner approved this plan and Native execution on 2026-10-19. Core implementation and independent-review fix pass completed; final browser/visual acceptance remains open because browser access was policy-blocked. See the versioned delivery report for actual evidence rather than interpreting unchecked historical steps as execution claims.

## Global Constraints

- Existing storefront identities, home palette, products, URLs and publication safeguards must remain intact.
- Never reset an existing database.
- Do not rewrite historical published snapshots.
- Souvenir taxonomy is unchanged.
- Gaiters and trekking poles are separate children. Unspecified subgroups are not inferred.
- No seeded products, fake collections or fabricated purchase availability are introduced.
- Deployment, external push, new collections content and product reassignment are not implicit approvals.
- Work in the current isolated checkout after verifying its git/worktree state; preserve the pending local-integration report edit. Commit only task-specific files.
- Read AGENTS.md and the installed Next guides for page, server action, cache and not-found conventions before code. Use apply_patch for source edits.
- Schema application and provisioning target disposable tests and the identified disposable preview database only. Stop if database ownership/environment is uncertain. An owner database requires separate approval.

## Review Focus

1. A pre-existing Jeweli product with draft or published slug `collections` must block route rollout without silently changing its URL (Task 2).
2. A syntactically valid but unknown category must not display the entire catalog or pretend the filter succeeded (Task 3).
3. Products removed from publication after a collection publishes must disappear from its public view without leaking their drafts (Task 5).
4. Concurrent product/collection edits during publication must not publish an unreviewed membership or stale reference set (Task 4).
5. At widths around the home mobile breakpoint, links must remain accessible exactly once, with no overlap or focusable hidden copies (Task 1).

## Files and responsibility boundaries

- `src/components/navigation/public-navigation.tsx`, its existing `.test.ts`, and `src/app/home.css`: home-only visual placement and responsive navigation.
- New `src/modules/products/domain/taxonomy.ts` and `.test.ts`: exact root/child configuration and pure tree helpers, no database imports.
- Existing `src/modules/products/infrastructure/categories.ts`, `seed.ts`, `scripts/provision-catalog.ts`, category fixtures: audited, idempotent provisioning.
- `prisma/schema.prisma`, new `prisma/migrations/<timestamp>_storefront_taxonomy/migration.sql`: additive category and collection persistence.
- New `scripts/check-storefront-taxonomy.ts`: read-only collision preflight.
- Existing product validation, published query, catalog hero/list, product form and admin product pages: hierarchical selection and published filtering.
- New `src/components/navigation/store-category-menu.tsx`: local accessible category disclosures; consumed by `site-frame.tsx` and `storefront-brand.ts` configuration.
- New `src/modules/collections/domain/{types,validation}.ts`, `application/{repository,service,form-state}.ts`, `infrastructure/{repository,published,index}.ts`: collections only; colocated unit tests use `.test.ts`.
- New `src/components/collections/{collection-form,collection-view}.tsx`: editing and shared preview/public rendering.
- New public `src/app/fa/jeweli/collections/page.tsx` and `[slug]/page.tsx`; new admin `src/app/fa/admin/collections/{page,actions}.tsx` (actions is `.ts`), `[id]/page.tsx` and `[id]/preview/page.tsx`.
- Existing `src/app/fa/admin/layout.tsx`, `src/app/sitemap.ts` and tests: discoverability, published-only sitemap and admin access.
- New integration tests `tests/integration/{catalog-taxonomy,collection-publication}.test.ts`; delivery report `docs/implementation/storefront-taxonomy-v0.1.0.md`.

## Task 1: Home left-side navigation

**Interfaces:** Keep `PublicNavigation(): React.JSX.Element`; no changes to route APIs. A home-only secondary-link group is placed before utility controls on desktop and inside the collapsed primary navigation on mobile using responsive visibility, with only one accessible copy at each width.

- [ ] Write failing assertions in `public-navigation.test.ts`: `/fa` has home-left Gallery then Membership then utilities; `/fa/tours` retains the existing primary links; all disclosures retain unique controls/IDs. Add a browser test case to `tests/e2e/ux.spec.ts` for exact accessible link counts at 390, 1320, 1321 and 1440 pixels and Escape focus restoration.
- [ ] Run `npm test -- src/components/navigation/public-navigation.test.ts`; confirm intended assertions fail before changing implementation.
- [ ] Modify navigation and scoped home CSS only; maintain centered logo, plain white link styling, existing hero and mobile menu behavior. Keep hidden copies out of the accessibility tree; close both link groups on navigation.
- [ ] Rerun the focused unit test; browser-check requested widths using approved browser tooling during Task 7. Record actual checks separately from authored automated tests.
- [ ] Commit only navigation, CSS and its tests: `feat: place home gallery and membership left of logo`.

## Task 2: Category configuration and additive persistence

**Interfaces:** Export `CategoryNode = { id: string; storefront: Storefront; slug: string; name: string; parentId: string | null; sortOrder: number }`, `catalogTaxonomy: readonly CategoryNode[]`, and `categorySlugs(rows: readonly CategoryNode[], storefront: Storefront, slug: string): string[] | null` from taxonomy.ts. Return root plus direct children, exact child, or null for unknown. IDs for existing roots remain `jeweli-necklaces`, `jeweli-rings`, `travel-camping`; other root IDs are `jeweli-<slug>`/`travel-<slug>`, child IDs `travel-<slug>`. Use the spec's exact names, slugs and ordering. Preserve omitted legacy categories.

- [ ] Write taxonomy unit tests asserting the complete five/five root arrays, all 21 Travel Shop children, empty children for yoga-sports/gadgets-tools, and no sixth Collections product category. Assert `categorySlugs(rows,'TRAVEL_SHOP','hiking')` includes hiking and its six children, but not camping.
- [ ] Run `npm test -- src/modules/products/domain/taxonomy.test.ts`; confirm the missing helper/configuration fails.
- [ ] Implement typed configuration/helpers. Extend existing `provisionCatalogCategories(database: PrismaClient, input: unknown)` to accept optional parentId/sortOrder without breaking old JSON files; keep its `{ configured, changed }` result. Validate the entire resulting graph including stored rows, lock category configuration transactionally, provision parents first, and audit only actual changes. Omitted optional fields preserve stored parent/order; explicit null detaches a node only when the resulting graph is valid.
- [ ] Write integration tests for repeat provisioning (`changed === 0`), changed ordering/parent auditing, cross-storefront FK rejection, self-parent/cycles/depth rejection, identity conflict rollback and no deletion of legacy products/categories. Verify old four-field provisioning remains accepted.
- [ ] Add migration for nullable parentId, sortOrder default 0, same-storefront relation/FK, parent index and self-parent CHECK. Depth and cycle checks are transactional application invariants, not falsely claimed as FK guarantees. Include collection tables from Task 4's schema contract in the same migration before any application; add restrictive keys/indexes and no destructive SQL.
- [ ] Implement read-only preflight script checking JEWELI `slug` and `publishedSlug` equal `collections`; return nonzero and print IDs/counts, never credentials or product bodies. Test its exported `assertCollectionRouteAvailable(rows: {id:string; slug:string; publishedSlug:string|null}[]): void` with conflicting draft and published slugs. Run before rollout; any collision blocks rollout pending owner direction.
- [ ] Update seeding/category example configuration from the shared taxonomy without removing souvenir/legacy rows. Build the operator JSON configuration from typed data in the provision script via an explicit `--approved-storefronts` mode; preserve existing path mode. Never provision just by importing a UI module.
- [ ] Run `npm run db:generate`, taxonomy/category unit tests and `npm run test:integration -- tests/integration/catalog-taxonomy.test.ts tests/integration/catalog-provisioning.test.ts tests/integration/product-schema.test.ts`. Use existing disposable setup, including populated-before-migration fixtures; confirm products and snapshots unchanged.
- [ ] Commit configuration, schema/migration, preflight and tests: `feat: add compatible storefront category hierarchy`.

## Task 3: Hierarchical navigation, filters and product management

**Interfaces:** Keep `publishedProducts(storefront: Storefront, query?: CatalogQuery): Promise<PublicProduct[]>` backward-compatible. Add `resolveCatalogCategory(rows: readonly CategoryNode[], storefront: Storefront, query: CatalogQuery): { invalid: boolean; slugs?: string[] }`; catalog rendering uses the same resolver as filtering. No change to persisted ProductDefinition snapshots.

- [ ] Write failing unit/integration assertions: root filtering includes published child snapshots, child filtering is exact, draft recategorization is invisible, legacy backpacking remains selectable/addressable, unknown/repeated/malformed query is invalid, souvenir behavior is unchanged. Product fixtures retain current publishedRevisionId after hierarchy provisioning.
- [ ] Run focused tests in `src/modules/products/domain/query.test.ts` and new `catalog-taxonomy.test.ts`; confirm expected failure.
- [ ] Extend published query filtering through the resolver and persisted category rows. Keep product category filtering on published snapshot categorySlug. Update CatalogList's invalid state and grouped select, hero root quick links, and guide copy that currently mentions only camping/backpacking.
- [ ] Implement StoreCategoryMenu with ordinary anchor root links plus separate child-disclosure controls, keyboard Escape/outside-close handling and mobile wrapping. Jeweli navigation contains five roots plus the separate Collections destination; travel navigation contains exactly five configured roots. Legacy rows remain in an explicitly labeled filter group, not primary navigation. Preserve souvenir local navigation.
- [ ] Extend ProductForm category props and both admin product page queries to show parent/child context and legacy selections without changing product CRUD/publication semantics. Reserve the JEWELI slug `collections` on both create and edit, with validation errors preserving input. Travel Shop product slug `collections` remains permitted.
- [ ] Run product validation, category, navigation, site-frame and catalog hero unit tests plus taxonomy integration tests. Confirm the exact requested labels and ordering in rendered menus and form options.
- [ ] Commit touched UI/query/validation files and tests: `feat: wire hierarchical storefront browsing and selection`.

## Task 4: Versioned collection domain and repository

**Schema contract:** `ProductCollection` has id, unique draft slug, title, description, nullable coverMediaId, createdById, state, version, publishedRevisionId, unique nullable publishedSlug, publishedAt and timestamps. `ProductCollectionMember` has collectionId/productId composite PK and unique collectionId/position. `ProductCollectionRevision` has id, collectionId, version, state, authorId, immutable JSON definition and timestamp; unique collectionId/version and collectionId/id. The published pointer uses a composite FK binding revision to its owner. IDs use cuid; relations restrict deletion. Definition contains slug/title/description/optional coverMediaId/ordered productIds only. Use Task 2's single additive migration.

**Interfaces:** `CollectionInput = {slug:string; title:string; description:string; coverMediaId?:string; productIds:string[]}`; `CollectionDocument` adds id/state/version/createdById/publishedSlug/publishedAt. `CollectionRepository` exposes `create(actorId,input)`, `get(id)`, `list()`, `mutate(actorId,id,expectedVersion,change)` returning promises of documents (list returns array). Change is edit input or move next ContentState. `CollectionManagementService` exposes create/get/list/edit/move with the same ProductActor argument pattern as ProductManagementService. `parseCollectionInput(input:unknown): CollectionInput` validates bounded text/unique IDs. Bounds: slug 120, title 180, description 5000, product IDs 120 chars, up to 100 members; empty draft allowed.

- [ ] Write failing unit tests for malformed/duplicate IDs, blank title, excessive members, forbidden roles, invalid workflow transitions and stale versions. Use existing content `transition` policy, not a newly invented reviewer role: currently Admin/Super Admin can manage products; do not claim two-person approval unless policy actually enforces it.
- [ ] Run new domain/service tests; confirm RED before adding implementation.
- [ ] Implement domain, service and Prisma repository. Every write has audit/revision records in a transaction. Draft edits set Draft but retain public pointers. Use CAS updateMany(version), detect NOT_FOUND/CONFLICT, preserve last publication and allow explicit archival of published collections as products do.
- [ ] Lock the collection then distinct member product rows in deterministic ID order; reread membership/version/references after locking. Reject a changed reference set rather than validating rows outside the lock set. Validate JEWELI ownership and public Jeweli-compatible cover media. Publication requires reviewed Approved state, unchanged expected version and at least one eligible published member; reject nonpublished attached members at publication, while permitting them in drafts. Metadata/media eligibility must be rechecked inside the publishing transaction.
- [ ] Add real DB tests proving FK ownership, member position uniqueness, atomic rollback on failure, no draft metadata leakage, revision pointer integrity, last-publication preservation, stale version rejection and controlled concurrent archive/edit/publication interleavings. Product archival after a valid publication remains safe through Task 5's read projection.
- [ ] Run `npm test -- src/modules/collections` and `npm run test:integration -- tests/integration/collection-publication.test.ts`; expect all assertions passing.
- [ ] Commit domain/repository/tests: `feat: add audited versioned Jeweli collections`.

## Task 5: Published collections and public pages

**Interfaces:** `PublicCollection = {id:string; slug:string; title:string; description:string; coverMediaId?:string; productIds:string[]; publishedAt:Date}`. Export `publishedCollections(): Promise<PublicCollection[]>` and `publishedCollection(slug:string): Promise<{collection:PublicCollection; products:PublicProduct[]} | null>` from collections/infrastructure/published.ts. Resolve members through published-product projection in stored order; never read mutable product text/price. Cover rendering rechecks public visibility/storefront before returning a safe media URL; no arbitrary storage key exposure.

- [ ] Write failing public projection tests: no drafts/archived collections, published metadata survives draft edits, unpublished/archived product members disappear, restored eligible products use their currently published revision, member order survives, missing slug is null, empty public collection remains honest.
- [ ] Run focused collection published tests and confirm RED.
- [ ] Implement read projection and shared CollectionView, collection listing/detail routes with Jeweli storefront shell, Persian headings, requested Collections label, safe image fallback and existing ProductCard. Await Next route params; use notFound for unknown/unpublished collection; use installed page/cache guides. Do not invent collection content or hero imagery.
- [ ] Add canonical metadata and published-only collection list/detail sitemap entries; test draft slug never appears and archived URLs disappear. Ensure route preflight and product reserved-slug validation from Tasks 2/3 are prerequisites to enabling the route.
- [ ] Run collection projection/page unit tests, sitemap tests and collection DB tests; preserve existing Jeweli product detail route tests.
- [ ] Commit public routes/renderers/SEO/tests: `feat: publish Jeweli collection browsing`.

## Task 6: Collection administration and editorial actions

**Interfaces:** `CollectionFormState = {status:'idle'} | {status:'error'; code:string; values?:Record<string,string>; fieldErrors?:Record<string,string[]>}`. Server actions `createCollection(previous,data)`, `editCollection(id,expectedVersion,previous,data)` and `moveCollection(id,expectedVersion,next,previous,data)` return Promise<CollectionFormState>. Create redirects only after success. `readCollectionForm(data:FormData): unknown` extracts metadata and ordered repeated productIds without silently deduplicating malicious input.

- [ ] Write failing action tests: actor authorization on every call, positive expected version, duplicate/foreign IDs rejected, errors preserve entered metadata/order, redirect exceptions not swallowed and no revalidation on failed publication. Add admin layout link assertions.
- [ ] Run new actions/service tests and confirm RED.
- [ ] Implement guarded list/editor/preview pages, CollectionForm with accessible member selection and explicit ordering controls, optional cover selector and allowed workflow buttons. Preview is authenticated, marked unpublished and excluded from indexing. Query only JEWELI products/media options; all server writes still independently validate references. Do not rely on hidden fields for authorization or storefront restrictions.
- [ ] Wire service observer to invalidate `/fa/jeweli/collections`, old/new published detail URLs, `/sitemap.xml` and affected admin paths on successful publication/archive; use dynamic public reads so product archive does not leave stale collection members. Preserve existing origin/session protections rather than adding a parallel authentication layer.
- [ ] Run collection action/form/layout tests and integration publication tests. Verify non-admin cannot create/edit/preview and anonymous public users cannot see drafts.
- [ ] Commit admin UI/actions/tests: `feat: manage and review Jeweli collections`.

## Task 7: Full verification, preview and handoff

- [ ] Run `git diff --check`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:integration`, `npm run build`. Require exit 0 and record counts/output; a tool/environment failure is not a passed test. Existing dependency advisories are reported separately, not auto-fixed.
- [ ] Run the collision preflight against the positively identified disposable preview database; apply additive migrations with `npm run db:migrate`, then provision approved taxonomy using `npm run catalog:categories -- --approved-storefronts`. Verify no snapshot/product counts changed except explicit audit/configuration records. Do not print connection secrets.
- [ ] Reuse the running preview if healthy; restart only its identified process if required by schema/client changes. Verify HTTP responses for home, both shops, all roots and representative children, legacy backpacking and Collections empty state.
- [ ] Use browser tooling to verify home 390/1320/1321/1440 layouts, no overflow, link order/count and keyboard flows; Travel Shop child menu + root/child filtering; Jeweli Collections list/detail/admin ordering and validation. Any temporary collection fixture stays in the disposable DB and is explicitly labeled QA and archived afterward. Record screenshot paths and exact executed cases; automated browser tests authored but not run are labeled unexecuted.
- [ ] Request one whole-branch independent code review after implementation, per execution skill; fix confirmed findings with regression tests and rerun affected/full verification as warranted. Do not mark completion with unresolved blocking findings.
- [ ] Write `docs/implementation/storefront-taxonomy-v0.1.0.md` with affected files, migration/configuration evidence, test results, screenshot evidence and remaining restrictions. Preserve the unrelated local merge report. Commit only this feature's report and final changes.
- [ ] Deliver local preview links and actual integration status. This plan does not automatically authorize merging to another checkout, pushing remotely or applying changes to an owner/production DB.

## Plan self-review and handoff

Coverage: spec header is Task 1; configuration/schema/legacy compatibility Task 2; real selection/filtering Task 3; collection data/workflow Tasks 4 and 6; published UX/SEO Task 5; verification/report Task 7. Each Review Focus item has an explicit test in its owning task. No product-code changes are included in creating this plan.

Recommended method: Native execution in this session using superpowers:executing-plans, because collection data and publishing interfaces are tightly coupled and one implementer can keep them consistent with less dispatch overhead. Finish with one independent whole-branch review. Alternative: subagent-driven execution with an independent implementer/reviewer per task, at higher coordination cost. Await the owner's plan approval and method selection before implementation.
