# Jeweli and Travel Shop Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execution method is Native, already selected by the owner. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver browsable, persistently managed Persian Jeweli and travel equipment catalogs, without claiming that physical-product purchases are enabled.

**Architecture:** Add one Product/Category module to the existing Next.js Modular Monolith. Product revisions hold immutable definitions; a published revision pointer controls public projections independently of draft edits. Server Actions manage products with existing Admin authorization; public Server Components and a publication-checked media route expose approved snapshots only.

**Tech Stack:** Installed Next.js 16.3.8, React 19, strict TypeScript, Tailwind, Prisma/PostgreSQL, Better Auth, Vitest and Playwright; no new dependencies or vendor credentials.

**Spec:** `docs/superpowers/specs/2026-10-12-product-catalog-design.md` — approved 2026-10-12.

## Global Constraints

- Brand: white, `#5EE6ED`, `#F579D8`, `#FBC448`; reuse current CSS tokens.
- Public routes: `/fa/jeweli`, `/fa/jeweli/[slug]`, `/fa/travel-shop`, `/fa/travel-shop/[slug]`; management: `/fa/admin/products` and `/fa/admin/products/[id]`.
- Single Product entity; contexts `JEWELI` and `TRAVEL_SHOP`. No duplicate jewelry/equipment commerce engines.
- Profile: `Draft -> Internal Review -> Approved -> Published -> Archived`; draft edits retain the last published snapshot; archive may withdraw a live snapshot from Draft.
- Prices are optional integer minor units plus configured ISO currency (`SETTLEMENT_CURRENCY`, default IRR); never floating point. No buy button, cart, checkout, inventory reservation or shipping promises.
- Only public, publication-approved media is usable; protected gallery originals remain protected. Fixture products/prices/artwork are explicitly fictional and seeds refuse production.
- Admin checks apply to each draft read and mutation, not merely layout/navigation. Members/VIP are not administrators.
- New additive migration only. Keep current preview on port 3000 and its data untouched; run browser acceptance on `TRAVELI_E2E_PORT=3001` in an independent snapshot.
- Read applicable installed `node_modules/next/dist/docs/` guides before route/action/component code: layouts/pages, forms, updating-data, redirect, metadata and route handlers. Do not assume historical Next APIs.
- Every task follows test-first RED→GREEN, focused regression plus lint/typecheck, then a commit. Git commands use `-c safe.directory=C:/sepehr/traveli/traveli-web` on this checkout. Do not mark unchecked tasks complete before their checks pass.

## Review Focus

1. A category/media ID forged across storefronts or from the protected gallery must fail without writing a product: Tasks 1–3 and 5.
2. Draft changes to slug, category, price or media must not leak into a live detail, facet or media endpoint: Tasks 2, 3 and 5.
3. Two edits/publications with the same version must create one winner and no orphan revision/audit: Task 2.
4. Repeated/malformed category query parameters and a crafted `</script>` product title/specification must not produce cross-store results or injected markup/schema: Tasks 4–5.
5. Withdrawal during a draft edit must hide the old public URL, media and sitemap entry; direct unauthorized Admin/action access must remain denied: Tasks 2–3 and 6–7.

## File and interface map

- `src/modules/products/domain/types.ts`: `Storefront = 'JEWELI' | 'TRAVEL_SHOP'`, `Specification = { key: string; value: string }`, `ProductDefinition`, `ProductInput`, `ProductDocument`, `PublicProduct` and `CatalogQuery`.
- `domain/validation.ts`: `parseProductInput(input: unknown, currency: string): ProductInput`, `parseProductEditInput(input: unknown, currency: string): ProductEditInput`; `parseCatalogQuery(input: Record<string, string | string[] | undefined>): CatalogQuery`.
- `application/repository.ts`: `ProductRepository` and `ProductActor = { id: string; roles: string[] }`.
- `application/service.ts`: `ProductManagementService.create(actor, input)`, `.get(actor, id)`, `.list(actor, storefront?)`, `.edit(actor, id, expectedVersion, input)`, `.move(actor, id, expectedVersion, next)`; returns `ProductDocument`. `create/edit` parse raw input with configured currency. `get/list` return drafts only after Admin checks.
- `infrastructure/repository.ts`: `PrismaProductRepository(database: PrismaClient)` implements atomic category/media validation, compare-and-swap mutation, revision and audit persistence.
- `infrastructure/published.ts`: `publishedProducts(storefront: Storefront, query?: CatalogQuery): Promise<PublicProduct[]>`, `publishedProduct(storefront, slug): Promise<PublicProduct | null>`, `publishedProductMediaKey(id): Promise<string | null>`.
- `infrastructure/index.ts`: singleton `productService`, wired to `db`, configured currency and publication observer; `infrastructure/seed.ts`: `seedProducts(database, adminId): Promise<void>`.
- `media.ts`: `CatalogMediaProvider.read(key: string): Promise<{ body: string; mimeType: string }>` and deterministic `LocalCatalogMediaProvider` for new catalog-only keys.
- `src/components/products/`: shared list, card, detail and management form components; route files compose them and never reproduce business rules.
- `src/modules/seo/product-data.ts`: `productStructuredData(product: PublicProduct, origin: string): string` and `catalogStructuredData(items: PublicProduct[], path: string, origin: string): string`.

`ProductDefinition` contains storefront, category ID plus captured category slug/name, slug, title, body, specification entries, optional brand/warranty, optional decimal-string `priceMinor`, configured currency, optional public media ID and server-controlled `seedOnly`. `ProductInput` accepts SKU/storefront on creation plus editable fields; `ProductEditInput = Omit<ProductInput, 'sku' | 'storefront'>`. Edit parsers reject supplied SKU/storefront rather than silently changing them. `seedOnly`, captured category metadata, actor/state/version/publication metadata are never accepted from clients. Currency is derived from configuration; if an input supplies a conflicting currency it fails. `ProductDocument` adds ID/SKU/state/version/publication metadata; SKU and storefront are immutable after creation. `PublicProduct` is the published definition plus ID/SKU/publishedAt and optional controlled `mediaUrl`; never return storage keys or draft metadata.

## Task 1: Product definition validation and relational schema

**Files:** Create `src/modules/products/domain/{types,validation}.ts`, `src/modules/products/domain/validation.test.ts`, `tests/integration/product-schema.test.ts`, `prisma/migrations/202610120001_product_catalog/migration.sql`. Modify `prisma/schema.prisma`, `tests/operations/restore.test.ts`.

**Interfaces:** Produces the types/validation above and Prisma models `ProductCategory`, `Product`, `ProductRevision`. Consumes existing User/MediaAsset relations and content workflow states.

- [ ] Write unit assertions: `priceMinor: '9007199254740993'` survives exactly; `'-1'`, `'1.5'`, `'1e3'`, comma-grouped strings and values above PostgreSQL signed bigint max fail. Omitted price is allowed; wrong currency, invalid slug, empty title, duplicate specification keys and more than 20 entries fail. Bound title 180, body 50000, slug 120, SKU 80, specification key 80/value 500 and optional brand/warranty 180/2000 characters.

```ts
it('keeps monetary integers beyond Number safe precision exact', () => {
  const input = { storefront: 'JEWELI', sku: 'J-SAMPLE', categoryId: 'jeweli-rings',
    slug: 'sample-ring', title: 'نمونه حلقه', body: 'شرح آزمایشی', specifications: [],
    priceMinor: '9007199254740993' };
  expect(parseProductInput(input, 'IRR').priceMinor).toBe('9007199254740993');
  expect(() => parseProductInput({ ...input, priceMinor: '1.5' }, 'IRR')).toThrow();
});
```
- [ ] Run `npm test -- src/modules/products/domain/validation.test.ts`; observe missing validation behavior, then implement minimal parsers/types and rerun green.
- [ ] Write real DB assertions that duplicate SKU and `(storefront, slug)` fail and mismatched category/storefront or missing User/MediaAsset FK cannot persist. Run `npm run test:integration -- tests/integration/product-schema.test.ts` before adding the schema/migration; the RED must identify missing product schema, not a broken database startup.
- [ ] Add Category `{id, storefront, slug, name}` with unique `(storefront,slug)` and `(id,storefront)`; Product includes storefront/category compound FK, immutable SKU, draft definition, state/version, nullable published revision pointer/time and unique `(storefront,slug)` plus `(storefront,publishedSlug)`. Revision has `(productId,version)` unique, author/state/time and validated JSON definition (money stored as decimal string in revision JSON); draft price uses nullable PostgreSQL BigInt. Snapshot publication points to a revision of the same product, enforced by a compound FK. Add DB append-only UPDATE/DELETE rejection for ProductRevision.
- [ ] Update the restore drill's expected migration count from six to seven and report wording for current schema; retain historical evidence unchanged. Run Prisma generation, focused units/DB test, `npm run test:restore`, lint and typecheck; all exit 0 before commit.
- [ ] Commit `feat: define shared product catalog schema`.

## Task 2: Transactional management and public snapshot queries

**Files:** Create `src/modules/products/application/{repository,service}.ts`, `src/modules/products/infrastructure/{repository,published,index}.ts`, `tests/integration/product-publication.test.ts`, `src/modules/products/domain/query.test.ts`.

**Interfaces:** Implements the service/repository/public query contracts in the file map. `ProductRepository` supplies `create(actorId,input)`, `get(id)`, `list(storefront?)` and `mutate(actorId,id,expectedVersion,change)`; mutations return `ProductDocument`. `change` is either `{kind:'edit', input: ProductEditInput}` or `{kind:'move', next: ContentState}`. Observer receives before/after public paths for revalidation. Public query helpers bind the singleton db; repository tests may use the injected integration database.

- [ ] Write DB test `published product remains unchanged through draft edits`: create as Admin, review/approve/publish, then edit title/slug/category/price/media; old public slug still resolves to old values and draft slug returns null. Assert stored published revision cannot be modified.
- [ ] Write DB test `concurrent writes have one winner`: two edits at the same version produce one success/one CONFLICT and exactly one new revision/audit; unauthorized actor changes nothing. Write `archive from edited draft withdraws live snapshot` and category/media forgery tests.

```ts
// After create/review/approve/publish of sample-ring at 2000000 IRR:
expect(await publishedProduct('JEWELI', 'sample-ring')).toMatchObject({ priceMinor: '2000000' });
// After editing only the draft to new-ring / 3000000 IRR:
expect(await publishedProduct('JEWELI', 'sample-ring')).toMatchObject({ priceMinor: '2000000' });
expect(await publishedProduct('JEWELI', 'new-ring')).toBeNull();
```
- [ ] Run `npm run test:integration -- tests/integration/product-publication.test.ts` and capture RED before repository behavior; implement transaction/CAS plus audit/revisions and tested workflow transitions. Category changes stay within immutable storefront. Only `visibility='public'` media may be assigned; category name/slug, price and media belong to each revision definition.
- [ ] On publication, promote that revision and its slug atomically; on withdrawal, clear published pointer/slug/time. Enforce live slug uniqueness with rollback and map duplicate/conflict errors to bounded domain codes. On edits retain all public pointers. Public list/filter/detail must read published definitions rather than join draft fields; malformed/multiple category parameters return no products with a controlled invalid-filter state.
- [ ] Add parser assertions `category:['rings','camping']` is invalid and unknown query keys cannot alter storefront/state. Execute focused tests, all unit tests, lint/typecheck; commit `feat: persist product revisions and publication`.

## Task 3: Public catalog media and repeatable development fixtures

**Files:** Create `src/modules/products/media.ts`, `src/modules/products/media.test.ts`, `src/modules/products/infrastructure/seed.ts`, `src/app/api/catalog/[id]/media/route.ts`, `tests/integration/product-media.test.ts`. Modify `prisma/seed.ts`.

**Interfaces:** Implements catalog media provider and `publishedProductMediaKey(id)`. `seedProducts` uses existing Admin and the Task 2 service to publish samples, never bypasses publication/audit. Media keys are a separate allowlist, e.g. `catalog/jeweli-sample` and `catalog/travel-sample`.

- [ ] Add tests: unpublished/missing/withdrawn product has no media key; forged private media and `protected/vip` cannot be read through catalog provider; draft media edit leaves published media unchanged. Unknown catalog keys return NOT_FOUND. Run focused units/DB tests for RED.

```ts
await expect(new LocalCatalogMediaProvider().read('protected/vip')).rejects.toThrow('NOT_FOUND');
expect(await publishedProductMediaKey('nonexistent-product')).toBeNull();
```
- [ ] Implement simple deterministic SVG placeholders using approved colors, not claimed product photographs. Media GET uses only server-resolved published/public asset, no client storage-key query; respond nosniff, restrictive SVG CSP and no-store to make withdrawal immediate. Missing/non-public media is 404 without key disclosure.
- [ ] Seed stable Jeweli categories rings/necklaces and Travel Shop categories camping/backpacking. Published fixtures: Jeweli `sample-ring`, SKU `JEWELI-SAMPLE-RING`, title “نمونه حلقه سفر”, category rings, price `'2000000'`; Travel Shop `sample-tent`, SKU `TRAVEL-SAMPLE-TENT`, title “نمونه چادر سفر”, category camping, price `'3000000'`. Draft fixture: Jeweli `draft-pendant`, SKU `JEWELI-DRAFT-PENDANT`, title “نمونه گردنبند پیش‌نویس”, category necklaces, absent price. Mark `seedOnly=true` and use configured currency. Repeat seeds must not duplicate products/revisions or overwrite an edited sample. Production seed invocation rejects before writes.
- [ ] Assert repeat seed counts stable and published filters never show draft fixture. Run focused tests/lint/typecheck; commit `feat: add safe catalog media and development samples`.

## Task 4: Published catalog listings, navigation and facet SEO

**Files:** Create `src/components/products/{catalog-list,product-card}.tsx`, `src/app/fa/jeweli/page.tsx`, `src/app/fa/travel-shop/page.tsx`, `src/modules/seo/product-data.ts`, `src/modules/seo/product-data.test.ts`, `tests/e2e/catalog.spec.ts`. Modify `src/components/navigation/public-navigation.tsx`, `src/modules/seo/route-policy.ts`, `src/modules/seo/metadata.ts`.

**Interfaces:** `CatalogList({storefront,query}: {storefront: Storefront; query: CatalogQuery})` consumes Task 2 public projections. `ProductCard({product}: {product: PublicProduct})` links to the snapshot's storefront/slug. SEO functions use escaped JSON strings.

- [ ] Browser RED: navigation reaches both routes; guest sees the correct published sample only, not a draft; selecting category updates shareable URL; unknown/repeated/cross-store category shows controlled empty/invalid state without leakage. Mobile navigation exposes both links without horizontal overflow.

```ts
await page.goto('/fa/jeweli?category=camping');
await expect(page.getByRole('link', { name: 'نمونه چادر سفر', exact: true })).toHaveCount(0);
await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${appOrigin}/fa/jeweli`);
```
- [ ] Implement brand-consistent intro/filter/result/grid/empty states with Server Components and accessible labels. Show “نمونه آزمایشی” for fixture products and “خرید آنلاین در این مرحله فعال نیست” as honest catalog copy; omit active purchase controls. Decimal-string prices use BigInt-safe Persian formatting, IRR displayed as ریال; absent price has no fabricated number.
- [ ] Give each product card's detail link an accessible name equal to its published title; render price/category outside that name so browser tests and assistive navigation remain consistent.
- [ ] Test schema containing `</script>` title is escaped and schema is ItemList with public URLs only. Filtered pages have base canonical plus noindex; unfiltered listing is indexable. Extend metadata options without changing existing route defaults. English behavior remains unchanged.
- [ ] Run unit SEO tests and `npm run test:e2e -- tests/e2e/catalog.spec.ts` in isolated environment/port, lint/typecheck; commit `feat: publish Jeweli and travel equipment catalogs`.

## Task 5: Product detail pages, snapshot metadata and sitemap

**Files:** Create `src/components/products/product-detail.tsx`, `src/app/fa/jeweli/[slug]/page.tsx`, `src/app/fa/travel-shop/[slug]/page.tsx`. Modify `src/app/sitemap.ts`, `src/modules/seo/product-data.ts`, `src/modules/seo/product-data.test.ts`, `tests/e2e/catalog.spec.ts`.

**Interfaces:** `ProductDetail({product}: {product: PublicProduct})`; detail pages await installed-version async `params` and consume `publishedProduct(storefront,slug)`; sitemap consumes both published storefront lists.

- [ ] Browser RED: known published slug has correct title/specifications/price/media/back link; guessed draft, other-store slug and missing slug give 404 without draft data. Crafted title/body/specifications render as text; no HTML/script execution. Published detail has a single canonical and Product schema without Offer/review/stock promises.

```ts
expect((await request.get('/fa/jeweli/nonexistent-product')).status()).toBe(404);
const json = JSON.parse(productStructuredData(publishedFixture, appOrigin));
expect(json['@type']).toBe('Product');
expect(json.offers).toBeUndefined();
expect(json.aggregateRating).toBeUndefined();
```
- [ ] Implement responsive media/information detail, generated metadata from published snapshot and safe Product serialization; use notFound for absent snapshots. No Offer, rating, supplier delivery/stock claims or active buy control.
- [ ] Add both listings and published detail URLs to sitemap; no drafts/private/Admin/filtered URLs. Unit assert absent optional media/price doesn't create invented fields. Browser assert snapshot remains unchanged after draft edit and withdrawn URLs disappear from sitemap/media/detail (management setup uses actual service/admin workflow).
- [ ] Run focused SEO/browser/DB tests, lint/typecheck; commit `feat: add published product details and catalog SEO`.

## Task 6: Authorized product manager and form states

**Files:** Create `src/app/fa/admin/products/page.tsx`, `src/app/fa/admin/products/[id]/page.tsx`, `src/app/fa/admin/products/actions.ts`, `src/components/products/product-form.tsx`, `src/modules/products/application/form-state.ts`, `src/modules/products/application/form-state.test.ts`, `tests/e2e/admin-products.spec.ts`. Modify `src/app/fa/admin/content/page.tsx` for reciprocal management link only.

**Interfaces:** `ProductFormState = {status:'idle'|'error'; code?:'VALIDATION'|'CONFLICT'|'FORBIDDEN'; fieldErrors?:Record<string,string[]>; values?:Record<string,string>}`. Actions `createProduct(previousState,data)`, `editProduct(id,expectedVersion,previousState,data)`, `moveProduct(id,expectedVersion,next,previousState,data)` return state or redirect on successful create. Each obtains actor with `requireRole('Admin')`; no supplied actor/role/state bypass.

- [ ] Browser RED: guest manager page goes to `/fa/login`; logged-in ordinary member sees controlled forbidden content and no draft fields. Admin sees draft list and can create both product kinds, edit and review/approve/publish/withdraw. Direct action requests/service calls by member are denied without side effects.

```ts
await page.goto('/fa/admin/products');
await expect(page).toHaveURL(`${appOrigin}/fa/login`);
// Separate logged-in member context; this must not return draft data:
await expect(productService.get({ id: memberId, roles: ['Member'] }, draftId)).rejects.toThrow('FORBIDDEN');
```
- [ ] Implement per-page/action guards. Render a controlled forbidden result for authenticated non-admin without querying drafts; do not enable Next's experimental forbidden API just for this feature. The existing Content manager's behavior beyond the reciprocal link is unchanged.
- [ ] Form fields: storefront/category, SKU/slug on create; title/body, optional price, public-media selection, optional brand/warranty and validated specification entries. Currency comes from server configuration. Read-only immutable identifiers on edit. Use useActionState/pending fieldset and alert; field-level errors preserve input; CONFLICT preserves typed values and offers reload, without blind overwrite or automatic retry.
- [ ] Test malformed specification JSON/money and stale versions through the form; no unhandled error page. Revalidate old/new published paths/listings/media/sitemap after moves; redirects occur outside error-catching blocks. Persian status labels map to the existing five domain state values. Add content↔product manager links without exposing Admin navigation as authorization.
- [ ] Run focused form unit, publication DB and Admin browser tests, lint/typecheck; commit `feat: manage catalog products with guarded publication`.

## Task 7: Complete slice acceptance, evidence and operational handoff

**Files:** Modify `tests/operations/restore.test.ts`, `docs/implementation/release-1-coverage.md`, `docs/implementation/progress.md`, `docs/runbooks/local-and-release.md`; create `docs/implementation/catalog-verification.md` and raw evidence directory `docs/implementation/evidence/<client-date>-catalog/`.

**Interfaces:** Existing `npm run verify:clean` remains the acceptance gate and already includes test:restore. Existing Native demo remains running; use a separate snapshot/database for all acceptance checks.

- [ ] Extend restore drill with public product snapshot/revision/media checks; never rewrite old six-migration evidence. Confirm seven migrations and all-table fingerprints survive cold restore, including immutable ProductRevision.

```ts
expect(before._prisma_migrations.rows).toBe(7);
expect(before.ProductRevision.rows).toBeGreaterThan(0);
expect(await fingerprint(db)).toEqual(before);
```
- [ ] Perform one fresh whole-change review using executing-plans' required Native review, confined to this slice; resolve reportable findings with focused RED→GREEN tests. No review-based success claims without execution evidence.
- [ ] Run `TRAVELI_E2E_PORT=3001 npm run verify:clean` using PowerShell environment syntax on Windows. Require lockfile install, Prisma generation, lint, typecheck, all unit/DB/restore/browser tests and production build to exit 0. Retain source hash, counts, timings, logs and mobile/catalog screenshots. A failed/interrupted run remains evidence and cannot mark acceptance complete.
- [ ] Update scope coverage: catalog/management complete only after gate; simple product sales, Journey/Experience, search, unified dashboard and real providers remain open. Report exact external product imagery/copy/pricing and launch prerequisites; do not declare whole Release 1 complete.
- [ ] Provide a current-data-safe preview after acceptance: never seed/reset the existing demo silently. A separate Native preview may use another allocated port/isolated database; document it and link both catalogs for the owner. Production seeds stay disabled.
- [ ] Commit `test: verify complete managed product catalog slice` after all gates pass.

## Self-review and handoff

Spec coverage checked: storefronts/details, shared product identity/category/money, immutable publication, draft privacy, public media, management and error states, responsive brand, SEO/sitemap, seed safety and complete acceptance each have a task. Review Focus cases are assigned above. No new dependency, vendor signup, actual purchase policy or general Admin dashboard is needed to implement this plan.

Plan is ready for owner review; all implementation boxes remain unchecked. Preserve **Native** execution after approval. Do not interpret the approved spec as approval of this newly written plan; writing-plans requires its review before implementation.
