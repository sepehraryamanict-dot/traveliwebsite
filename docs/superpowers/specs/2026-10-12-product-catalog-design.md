# Jeweli and Travel Shop catalog design

Status: written design approved by the owner on 2026-10-12. Execution method: Native, preserved from the original project instruction. The owner requested the implementation plan; plan review precedes product implementation. No product code or migration has been written for this slice.

## Intent and success

Visitors should be able to reach Jeweli and travel equipment from the main navigation, browse category-appropriate products and open a useful product detail page. An authorized manager must be able to create, review, publish, edit and withdraw those products without a code edit. Persisted product publication is authoritative; an unpublished product is never returned through public routes or queries. The existing white/#5EE6ED/#F579D8/#FBC448 theme remains the brand foundation.

The catalog is the next slice, not completion of product sales. Checkout, stock reservation, shipping quotation, supplier settlement and product refunds are separate work. There will be no active buy button or suggestion that a real purchase can occur during this slice.

## Considered approaches

1. Static showcase pages are quickest but provide no product management and duplicate product truth. Rejected for this platform.
2. A single Product/Category module with persistent publication and small Admin editor is recommended. It supports both storefronts and gives the next sales slice an authoritative product identity.
3. Full commerce, shipping and inventory at once would postpone visible catalogs and mix several unapproved policies. Defer those behaviors to a separately reviewed sales slice.

## Public pages and experience

Routes: `/fa/jeweli`, `/fa/jeweli/[slug]`, `/fa/travel-shop`, `/fa/travel-shop/[slug]`. Main navigation uses “Jeweli” and “تجهیزات سفر”. Jeweli listing presents a Persian intro, collection/category filters, product cards and an honest empty state. Travel Shop uses the same accessible card/list components with equipment categories and its own intro. Filters are shareable query parameters, scoped to the storefront; unknown category/filter input cannot expose another store or a draft.

Each card shows published title, public product media or a deliberate accessible placeholder, category and configured price (if present). Detail pages show the published narrative, specifications, public media/alt text, displayed price/currency if present and a link back to the category. Avoid fabricated testimonials, discounts, warranties, scarcity and shipping promises. No product artwork or photograph is assumed to be a real brand asset. Development fixture items and prices are clearly labelled as fictional examples; real descriptions/photos/prices remain external content inputs.

Mobile layouts use the existing touch-target, focus and 16px-input conventions. Listings have an introduction, filter controls, result count, card grid and empty state; details have media and product information stacked on mobile and side-by-side at wider widths. Reuse current tokens instead of inventing another palette.

## Domain, data and publication

Add `src/modules/products` in the existing Modular Monolith, with domain/application/infrastructure boundaries. Product owns product identity, category, definition and publication. It does not own customer identity, payment transactions or order history, as required by Backend Contract 3.19.

Use one Product entity for both storefronts, not separate jewelry and equipment databases. Category has stable identity, storefront context (`JEWELI` or `TRAVEL_SHOP`), slug and Persian display name. Product has stable ID, unique SKU, category reference, slug unique within storefront, title, narrative, typed specification key/value entries, optional brand/warranty copy, optional integer-minor-unit price with ISO currency, media reference, publication state, optimistic version, author and timestamps. Stock and supplier/shipping transactions are not implemented or inferred from these descriptive fields. Never use floating point money; price/currency validation follows the existing settlement configuration, with IRR as development default.

Profile: `Draft -> Internal Review -> Approved -> Published -> Archived`, with the same explicit transition principles as current editorial content. Product revisions retain definition/category/price/media and author/version. Publishing records a complete immutable public snapshot. Editing a live item produces a draft while the last approved snapshot remains public. Archiving can withdraw that snapshot without publishing an unreviewed edit. Public projections read the snapshot, not draft fields, including category, price and media. Reuse tested workflow rules where they fit; keep Product business truth separate from news/tour Content records.

Create a new additive Prisma migration; do not edit six applied migrations. Non-production seeds include a small fictional selection for both storefronts and categories, are repeatable and cannot provision production offers. Production starts with no development products. Media must be explicitly public and published; current protected gallery originals must never be reused as catalog thumbnails. A provider-neutral public catalog media operation will return only approved public assets; local placeholders are deterministic code-native assets. No external CDN dependency is required.

## Management and authorization

Routes: `/fa/admin/products` and `/fa/admin/products/[id]`. Provide a product list, storefront/category filter, create form, editor, clear Persian status labels, review/publish/archive actions and links to the published detail. Add reciprocal navigation between the existing content manager and product manager. The unified `/fa/admin` dashboard remains the next management improvement, rather than a dependency on creating products.

Authorize every read of drafts and every mutation through the existing server-side Admin role checks. Anonymous visitors are directed to login for Admin pages; authenticated members without Admin see a controlled forbidden result with no product draft data. API/Server Action access remains independently guarded; a shared layout is not the security boundary. Do not change membership tiers into administrator permissions.

Use Server Actions for internal forms, bounded validation and compare-and-swap versions. Report validation and stale-version conflicts in the form, preserving entered data. A successful mutation persists the revision and audit event in the same transaction. Do not accept client-provided actor, publication metadata or unconstrained state. Public catalogue media reads require published/public checks even with a forged product/media URL.

## SEO and rendering

Public lists/details use Node Server Components and SSR, canonical Persian URLs and snapshot-only metadata. Published catalog details belong in sitemap; drafts/withdrawn slugs return 404 and are removed. Query-string filter pages canonicalize to the base listing and are non-indexable to avoid duplicate facets. Admin/editor pages are noindex and private/no-store. English continues to `/en/coming-soon`.

List schema is ItemList; details use Product with only actual published properties. Do not emit Offer availability, shipping promises, reviews or ratings that the catalog cannot substantiate. A price label alone does not establish a purchasable offer. Escape structured data using the existing safe serialization pattern.

## Acceptance and testing

TDD implementation must exercise the following breaks, not only assert rendered placeholders:

- Duplicate SKU/storefront slug or invalid money/category/media cannot create inconsistent records.
- A non-admin cannot read a draft or mutate products; guessed direct URLs do not leak draft fields or protected gallery media.
- Publishing exposes the approved snapshot only. Editing price/title/category/media cannot silently alter the live snapshot. Stale writes fail without losing data, audit or revisions.
- Withdrawing a live snapshot hides public detail and sitemap entry while retaining audit history.
- An admin can create, review and publish a fixture; a guest sees it in the correct storefront and detail. Other-store and unpublished filters never return it.
- Both catalogs have usable mobile navigation/forms, appropriate empty/error states, canonical metadata and noindex management routes.

Run focused unit, real PostgreSQL and browser tests for each task and commit completed tasks. Final slice acceptance includes lint/typecheck/all tests and clean production build using the existing verification command, keeping the current demo database isolated from tests.

## Scope and remaining inputs

No real vendors are needed for this catalog slice. Real imagery, product descriptions, commercial prices, warranty wording and confirmed category names replace explicitly marked non-production fixtures through the manager. There is no missing fact that requires inventing purchase, stock or shipping behavior here. The catalog must remain explicit about its current non-purchasing state until the separately implemented simple-sales slice passes acceptance.

Auction, reservation, supplier settlement, advanced AI, English translations and multi-currency settlement are outside this slice. Journey/Experience associations will be added through explicit relations when that domain is implemented; do not pretend existing news/tour records are those entities. Final release acceptance still requires those wider scope gaps and the external launch gates tracked in `docs/implementation/release-1-coverage.md`.
