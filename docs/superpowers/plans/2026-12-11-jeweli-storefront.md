# Jeweli Storefront Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved Jeweli brand-first storefront and product presentation. Delivery B below records the dependent commerce scope; its transactional extension requires a separate concrete implementation plan after the financial inventory, not guessed changes to existing checkout.

**Architecture:** Keep the existing published Product/ProductRevision, taxonomy, collection, cart and physical commerce infrastructure. Jeweli owns its presentation and a typed customization extension; do not duplicate the commerce engine or treat a request as a paid order. Separate delivery of the storefront from the transactional extension because current physical checkout supports a single fixed-price payment and does not yet implement production deposits.

**Tech Stack:** Existing Next.js 16.3, React 19, TypeScript, Prisma 6/PostgreSQL, Zod, Vitest and existing local preview. No new dependencies required for presentation or pricing rules.

**Spec:** `C:/sepehr/Т Я Λ V 'Σ L i/Т Я Λ V 'Σ L i   Website/structure documents/docs/jeweli-design-v1-2026-12-11.fa.md`

**Policy:** Same parent `docs/jeweli-order-policy-draft-2026-12-11.fa.md`.

## Global Constraints

- User approved both documents with final answer 4-A; final corrections are authoritative. Do not ask for the same design authorization again.
- Execute in the owner-approved existing linked worktree `code-worktrees/traveli website`, branch `codex/sync-local-2026-11-21`. Preserve unrelated dirty changes. Do not create a replacement checkout or reset/stash/commit other work.
- Official preview is port 3000. Verify the listener and process source before homepage edits. `Get-CimInstance` and `Get-NetTCPConnection` were denied in the sandbox; use an available read-only process facility or request a narrowly scoped read-only escalation. Do not switch ports or create a seeded replacement database.
- Before migrations, follow `docs/runbooks/start-local.fa.md` and take the established database backup. Never print environment files or secrets.
- Read relevant installed Next.js documentation before editing framework code; the server/client guide was read during planning.
- Light mode is light and restrained; dark background uses homepage navy `#101d30`, turquoise and existing gold. Reuse existing Persian font and theme storage (`traveli-home-theme`).
- Five categories exist at launch. Collections is independent from product category.
- Faceless neck and hand in selector; Eli and her 3D character belong in promotional imagery. No webcam, personal try-on, video upload or interactive 3D viewer.
- Color choices below the product image. Customization accepted only when enabled by Eli/content manager. Price adjustments add/subtract only. Price-setting authority remains Eli/authorized pricing role.
- Free custom requests remain unpriced/unpaid until Eli's offer and customer acceptance. Known-price choices can use direct purchase.
- Production deposit is 50% of accepted final item/options total, excluding shipping; settle the remainder at completion before shipping. 3D design service remains disabled. Foreign checkout remains disabled pending countries/payment/shipping setup.
- No generated/fake customer reviews, false stock, invented prices or conceptual assets labeled as real merchandise. Policy approval is commercial approval; final legal matching and production payment setup are separate launch dependencies.

## Current Inventory and Dependencies

- `src/app/fa/jeweli/page.tsx` currently invokes shared `CatalogList`.
- `src/components/products/catalog-list.tsx` already has unrelated equipment work; change only Jeweli dispatch/composition, preserving it.
- `src/components/products/product-detail.tsx` already has unrelated equipment work; add a scoped Jeweli dispatch instead of rewriting it.
- `src/app/fa/jeweli/[slug]/page.tsx` reads a published product and the existing `PurchaseControl`.
- `PublicProduct` and edit inputs have no typed Jeweli customization config yet. Product publication uses immutable revision definitions. Extend that contract rather than publishing draft controls accidentally.
- `CartItem` currently keys only `(cartId,productId)`, not selected configuration. `PhysicalOrder` currently has one provider reference and one payment status. Neither can silently represent configurable lines and two payments.
- Existing payment UI explicitly distinguishes local test payment from real payment. Preserve that truthfulness.
- Existing management is `Admin`/`Super Admin`; a content manager's ability to toggle customization needs a narrow existing capability mapping, not a broad finance grant.
- User estimates 70% assets ready. Exact directory was requested asynchronously; current project search found historic Eli/runway promotional images, not an authenticated inventory of faceless neck/hand merchandise photos.

## Review Focus

1. A forged hidden customization option must not change price or submit a private request when the menu is disabled.
2. Sending a custom reference/text cannot bypass Eli's review by reusing the normal cart endpoint.
3. Editing product prices after quote acceptance cannot change accepted amounts or already-paid deposits.
4. Payment callback replay, concurrent acceptance and double settlement must not record money twice or send an unpaid order.
5. Missing/unpublished imagery and stale category selection must not show another product's photo, enable draft purchases or invent merchandise.

## Delivery A — Storefront and Product Presentation

### Task 1: Bind approved assets and data

**Files:** Create `src/modules/jeweli/domain/presentation.ts`, `src/modules/jeweli/domain/presentation.test.ts`, and `src/modules/jeweli/infrastructure/presentation.ts`; new assets under `public/images/jeweli/` after inspection.

**Interfaces:** `JeweliPreview={productId:string;slug:string;title:string;category:'necklaces'|'rings';imageUrl:string;imageAlt:string}`. `selectJeweliPreviews(products:PublicProduct[],assets:JeweliPreview[]):JeweliPreview[]` returns only matching published, non-seed products, never a generic fallback linked to an unrelated product. Server reader uses existing publication APIs, never draft Product rows as public truth.

- [ ] Inspect supplied folder and view relevant images; map approved images to published product IDs/slugs. Do not edit reference photos without an image editing workflow.
- [ ] Write/run failing behavior tests for draft/seed mismatch, missing image mapping, duplicate mapping and category mismatch. Literal product fixtures prove that only correctly associated published merchandise enters the preview.
- [ ] Implement mapping, preserving current publication visibility checks. Read collections via existing published collection reader.
- [ ] Run `npx vitest run src/modules/jeweli/domain/presentation.test.ts` and relevant existing product publication tests.

### Task 2: Brand-first landing and selector

**Files:** Create `src/components/jeweli/jeweli-landing.tsx`, `jeweli-selector.tsx`, `jeweli.module.css`, `jeweli-selector.test.tsx`; modify `src/app/fa/jeweli/page.tsx` and scoped composition in `src/components/products/catalog-list.tsx` only as needed.

**Interfaces:** Server `JeweliLanding` receives published preview/collection data and existing catalog output. Client `JeweliSelector({items:JeweliPreview[]})` switches necklace/ring and active product. Each item links to `/fa/jeweli/${slug}`. No add-cart or custom request is submitted by selector.

- [ ] Build hero → faceless selector → categories → published collections → catalog → real story → Eli/organic design. Never invent story details or product photos when source content is absent.
- [ ] Preserve direct category query, invalid-filter state, pagination and existing `#store-catalog` links. Keep selector product list independent of the current catalog page so category pagination does not randomly replace campaign items.
- [ ] Verify real interaction: category switch selects a valid first item, selecting another product updates its image/name/link, failed image uses that same product's independent photo or clear state, empty groups cannot navigate to a stale previous item.
- [ ] Reuse homepage theme hook; apply theme to Jeweli shell/header/footer without leaking style to other storefronts. Night navy is `#101d30`; light remains truly light. Respect keyboard, focus and reduced motion.
- [ ] Verify at 390px and 1440px in official browser preview, with and without category query; check no horizontal overflow and correct destinations.

### Task 3: Jeweli product layout

**Files:** Create `src/components/jeweli/jeweli-product.tsx`, `jeweli-product.module.css`, `jeweli-product.test.tsx`; modify `src/components/products/product-detail.tsx` only for Jeweli dispatch and `src/app/fa/jeweli/[slug]/page.tsx` for data composition.

**Interfaces:** `JeweliProduct({product:PublicProduct,purchase?:ReactNode,reviews?:ReactNode,...existing slots})` retains existing metadata/publication contracts and purchase-state disclosures. Later configuration slot consumes the domain contract from Delivery B, not hard-coded color/pricing arrays.

- [ ] Arrange product gallery, actual color choices below image, details, price/purchase, story, actual size/care specifications and real reviews. Hide unsupported content rather than adding fake options.
- [ ] Ensure an unconfigured legacy product keeps truthful ordinary purchase availability; it does not acquire a custom menu or staged payment merely from redesign.
- [ ] Test Jeweli-specific layout behavior without regressing equipment/souvenir dispatch, publication and image seed labels.
- [ ] Verify browser at both widths and direct navigation to an existing published product.

## Delivery B — Configuration and Production Commerce Roadmap

This section is the next subsystem's scope and contracts, not an implementation-ready migration plan. Delivery A can proceed once real assets are mapped. Before implementing Delivery B, inventory the actual settlement/protected-order flows and produce an exact task plan with concrete persistence fields, method signatures and integration fixtures. User's design approval remains in force; do not re-ask the already settled business choices.

### Task 4: Validated configuration and money rules

**Files:** Create `src/modules/jeweli/domain/configuration.ts`, `pricing.ts`, `pricing.test.ts`, `request.ts`, `request.test.ts`; extend `src/modules/products/domain/types.ts`, `validation.ts`, `application/form-state.ts`, `infrastructure/repository.ts`, and `src/components/products/product-form.tsx` using a typed optional Jeweli profile. If persistence needs an added Product JSON field, add an additive migration; preserve publication snapshots and existing unrelated schema changes.

**Interfaces:** `quoteJeweliSelection(config,selection)` reads server config and validated selected IDs, not client prices. Result discriminates `{kind:'PRICED',totalMinor:string,depositMinor:string,balanceMinor:string}` from `{kind:'REVIEW_REQUIRED'}`. Disabled menu rejects submitted custom fields/IDs. `totalMinor` stays in configured settlement currency; IRR↔toman formatting is presentation, not float arithmetic. Deposit rounds deterministically with balance preserving exact total.

- [ ] Write failing tests first for add/subtract arithmetic, unknown/repeated option IDs, mutually exclusive choices, negative totals, integer bounds, disabled menu, inactive 3D flag, free text/photo forcing review and 50% deposit excluding shipping.
- [ ] Implement server-authoritative configuration/validation. Keep 3D activation false; a forged client request cannot purchase it.
- [ ] Enable authorized content manager toggle only through the existing capability system; pricing mutations require pricing authority. Add authorization tests for direct invocation, not only hidden buttons.
- [ ] Publish validated configuration in ProductRevision; draft edits cannot change public choices or accepted order snapshots.
- [ ] Verify existing product unit tests and configuration tests before transactional work.

### Task 5: Private request, quote and acceptance

**Files:** New `src/modules/jeweli/application/requests.ts`, `infrastructure/requests.ts`, private media adapter and tests; new `src/app/fa/account/jeweli-requests/` and `src/app/fa/admin/jeweli-requests/` routes/actions; additive request/quote persistence in Prisma migration.

**Interfaces:** `submitRequest(actor,input)` stores authenticated owner, published product revision, validated selection/text and private image references. `issueQuote(actor,requestId,expectedVersion,input)` records immutable price, time and terms. `acceptQuote(owner,quoteId,expectedVersion)` atomically pins snapshot and payable deposit; it does not mark a payment successful. State flow: SUBMITTED → QUOTED → ACCEPTED or DECLINED, with version checks. Superseded offers cannot be accepted.

- [ ] Write failing integration tests for ownership, role checks, menu disabled, invalid or another user's image, repeated submit, stale quote and unauthorized acceptance.
- [ ] Use existing session/CSRF/private storage primitives; images are private and not publicly reusable. Validate type/size on server and use opaque references; no video upload.
- [ ] Implement user request form and admin review/price/time actions, with no pay action for SUBMITTED/unpriced requests.
- [ ] Retain accepted amounts independently from later product/catalog edits. Verify transaction isolation and idempotency on acceptance.
- [ ] Run integration tests against the project's established test database strategy, not the official database for destructive fixtures.

### Task 6: Extend physical commerce for selected lines and two payments

**Files:** Extend existing cart/physical-order contracts, `src/modules/commerce/infrastructure/checkout.ts`, existing payments adapter/runtime and account/admin order screens; add staged-payment persistence in additive migration and focused domain/integration tests. Do not introduce a disconnected second financial ledger.

**Interfaces:** Existing physical commerce needs explicit configured-line identity, immutable accepted quote reference, total, deposit due, paid amount, settlement due and payment-stage references. A generic completed callback must apply only its expected stage amount/currency/owner and post once to the existing ledger. Production fulfillability requires verified settlement, not an admin checkbox alone.

- [ ] Design the minimal extension against existing settlement/protected-order invariants before migration; record exact new persistence fields and signatures in this task when inventory is complete. This is a required design refinement, not permission to use snapshot JSON to bypass existing invariants.
- [ ] Write tests first for different configured versions of one SKU in a cart, forged add-cart bypass, unavailable stock, duplicate/replayed callbacks, wrong amount/currency, simultaneous settlement, catalog edits after acceptance and shipping before final payment.
- [ ] Preserve ordinary fixed-price checkout. Add production deposit and final-settlement stages, and expose only provider capabilities actually configured. Local simulated payment stays explicitly labeled simulated.
- [ ] Account screen shows accepted quote, production stage, all verified payments and remaining amount. Admin can advance production only within allowed state transitions. Add cancellation/refund workflow consistent with approved policy and existing refund primitives.
- [ ] Back up the established local DB before applying additive migrations to preview. Never reset/seed/overwrite it. Run integration and existing checkout/payment/settlement tests.

## Task 7: Verification and handoff

- [ ] Run `npm test`, `npm run typecheck`, lint for touched files, existing catalog/commerce integration tests for affected surfaces. Report unrelated baseline failures by name without editing unrelated work.
- [ ] Build only when it will not corrupt the running official preview's output; follow the local runbook. Verify official port 3000 afterward.
- [ ] Browser-check light/dark landing, selector, product, ordinary cart, custom request without payment, quote acceptance/deposit and final-settlement gating. Use existing test provider only; no real money or external messages.
- [ ] Fresh independent final review of the task's diff and tests, not the unrelated working tree. Fix consequential findings and rerun affected checks.
- [ ] Update approved spec/implementation record with what is actually implemented, what is local-only and what still blocks production or foreign sales. Do not describe Delivery A alone as completed staged commerce.

## Progress at Plan Creation

- Approved design and policy recorded; current infrastructure and linked worktree inspected.
- No product code, schema or database changes made by this task yet.
- Assets directory requested from user; pending. Do not invent the missing merchandise images.
- Delivery B Task 6 requires precise financial extension design after scoped code inventory; do not implement guessed money flows.
