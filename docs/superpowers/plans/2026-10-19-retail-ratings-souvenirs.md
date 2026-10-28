# Public Retail, Ratings and Souvenir Discovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for the owner's preferred Native execution, or superpowers:subagent-driven-development only if the owner changes that choice. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable independent Travel Shop/Souvenir retail and authentic delivered-buyer ratings, with rating discovery and four provenance-aware souvenir entrances.

**Architecture:** Reuse shared cart/order/stock/payment boundaries; remove only the approved two-store narrative gate. Introduce a bounded ratings aggregate and normalized origin registry, then connect published souvenir snapshots and batch rating summaries to the existing storefronts. Keep independent user-owned ratings distinct from editorial revisions.

**Tech Stack:** Existing Next.js 16.3.8/React/TypeScript, Prisma 6.19.3/PostgreSQL, Zod, Vitest. No new dependency or gateway SDK.

**Spec:** `docs/superpowers/specs/2026-10-19-retail-ratings-souvenirs-design.md`, owner-approved 2026-10-19.

**Status:** Written plan awaiting owner review. Execution method preference: Native, preserved from the owner's prior explicit choice; do not start implementation until this plan is approved.

## Global Constraints

- For TRAVEL_SHOP and SOUVENIR_SHOP, remove only the Experience-link condition.
- JEWELI keeps its current linkage requirement because no change was requested or approved for it.
- Rating is an integer 1–5. One rating per active user/product, editable by its owner; buying the same product again does not create a second vote.
- Do not add a seller marketplace, supplier payouts, product variants, review text/moderation, recommendation algorithm or new payment provider to this slice.
- Use additive migrations, preserve existing IDs, category slugs, product URLs, old revisions and orders.
- Owner/production database changes need separate authority; start on disposable test/preview data only.
- No authoritative nationwide geography dataset is bundled or claimed in this proposal.
- Do not select a gateway, invent tax/shipping/refund terms or expose a local success button in production.
- Prior browser-policy limitations remain in force unless the product grants new access; do not bypass them through another browser/CLI/CDP.
- Verify the existing isolated worktree, read AGENTS.md and relevant installed Next page/action/cache guides, preserve the unrelated local-integration report edit. Use apply_patch and task-specific commits; no automatic merge/push/deployment.

## Review Focus

1. Account anonymization racing with a rating write must not leave a deleted user's score in the public average (Task 4).
2. Repeated purchases and concurrent submissions must never create extra votes or let a user claim another buyer's delivery (Task 3).
3. A later refund must not erase a genuine delivered-product rating or silently distort aggregates (Tasks 3/4).
4. An average rounded to 4.0 but actually below 4 must fail minRating=4; rating-source failure must not masquerade as zero votes or zero products (Task 5).
5. A draft origin/organic change, or a registry label edit, must not alter already-published souvenir badges and geography (Tasks 2/6).

## File boundaries

- Existing commerce `infrastructure/eligibility.ts`, purchase/checkout presentation and tests: narrow retail gate/copy change.
- New `src/modules/ratings/domain/{types,validation,ranking}.ts`, `application/{service,form-state}.ts`, `infrastructure/{repository,published,limiter,index}.ts`: owner-authorized rating writes, exact aggregation/ranking and bounded abuse protection; colocated unit tests.
- New `src/components/ratings/{rating-summary,rating-form,rating-panel}.tsx` and `src/app/fa/ratings/actions.ts`: accessible score entry and public/private feedback.
- New `src/modules/products/domain/souvenir-discovery.ts`, `infrastructure/geography.ts`, `src/components/products/souvenir-discovery-fields.tsx`: provenance schema/query helpers, registry and dependent admin inputs.
- New `src/app/fa/admin/origins/{page.tsx,actions.ts}` and `src/components/products/origin-registry-form.tsx`: protected registry management now, not a deferred data-entry feature.
- Existing Prisma schema/new migrations, product validation/form-state/repository/form/published projection, souvenir catalog/detail/navigation, catalog cards/filters, account order detail, privacy service and Product SEO: integration boundaries.
- New `tests/integration/{retail-eligibility,retail-ratings,rating-privacy,souvenir-discovery,retail-migration}.test.ts` and `tests/e2e/retail-ratings.spec.ts`; report `docs/implementation/retail-ratings-souvenirs-v0.1.0.md`.

## Task 1: Independent retail eligibility without weakening commerce

**Interfaces:** Keep `availabilities(client, ids, currency?): Promise<Map<string,Availability>>` and every existing cart/checkout public signature. Extract pure `requiresExperienceLink(storefront: Storefront): boolean` into `src/modules/commerce/domain/retail-eligibility.ts`; only JEWELI returns true. Do not duplicate price/stock/publication checks.

- [ ] Write failing tests: unlinked published stocked/positive-priced Travel Shop and Souvenir products can be added and quoted; unlinked Jeweli cannot. Unpublish the formerly associated experience and prove the two public shops remain eligible. Assert out-of-stock, corrupt snapshot identity, wrong currency, missing/zero price and production sample products still cannot be sold.
- [ ] Run `npm test -- src/modules/commerce/infrastructure/souvenir-eligibility.test.ts` and `npm run test:integration -- tests/integration/retail-eligibility.test.ts`; observe the missing independent eligibility assertion fail before code.
- [ ] Change the shared eligibility boundary, including callers performing checkout revalidation. Query narratives only when the requested set includes products that still need that gate. Preserve checkout locks/reservations/idempotency/provider behavior.
- [ ] Update PurchaseControl and related shopper text using actual checkout runtime capability: cart availability, explicit local test checkout, or unavailable production checkout. Do not imply a real checkout is working from cart eligibility alone.
- [ ] Run eligibility tests plus existing `inventory-cart.test.ts`, `physical-checkout.test.ts`, `order-operations.test.ts` integration suites and commerce unit tests; expect exit 0. Commit `feat: enable independent retail eligibility for travel and souvenirs`.

## Task 2: Additive geography/discovery persistence and protected data entry

**Interfaces:** `SouvenirDiscoveryInput = {local:boolean; craft:boolean; homemade:boolean; organicStatus:'NOT_CLAIMED'|'CLAIMED'|'VERIFIED'; organicEvidence?:string; provinceId?:string; cityId?:string}`. `SouvenirDiscoverySnapshot` adds trusted provinceName/cityName where IDs exist. Input IDs max120, evidence max2000; names are not client-authoritative. New helper `parseSouvenirDiscovery(input:unknown): SouvenirDiscoveryInput` and `validateDiscoveryForPublication(input:SouvenirDiscoveryInput): void` (local/craft requires both IDs; VERIFIED requires evidence). Registry fields: stable slug-like ID max120, name max180, sourceReference max500.

- [ ] Write failing pure tests: missing verified evidence rejected, incomplete draft geography allowed, new local/craft publication requires pair, homemade+organic overlap allowed, unsolicited client display names rejected.
- [ ] Run discovery tests; observe RED. Implement schema/validation helpers separately from product integration.
- [ ] Add `OriginProvince` (id/name/sourceReference) and `OriginCity` (id/provinceId/name/sourceReference), restrictive province relation and unique id/provinceId. Extend SouvenirProfile additively with nullable origin IDs, local/craft/homemade flags and organic status/evidence; city/province composite FK prevents cross-province pairs, and a CHECK forbids cityId without provinceId. Even draft validation rejects a city without its province; province-only/fully missing geography is allowed in drafts. Nulls/default NOT_CLAIMED are absence of new claims, not a backfill assertion about old snapshots.
- [ ] Add ProductRating/limiter schema according to Task 3's contract in a separate additive migration; never amend an applied migration. Generate Prisma client. Apply only to disposable fixtures; assert old product/order/category/revision records survive in `retail-migration.test.ts`.
- [ ] Implement `OriginRegistryService.list(actor)`, `.saveProvince(actor,input)`, `.saveCity(actor,input)` using active Admin/Super Admin guard, immutable IDs/parent identity, versioned/audited name/source updates and no delete. Provide actual admin page/forms/actions and navigation link. State clearly that entries are operator-configured, not a complete national registry. Do not insert fabricated cities into preview.
- [ ] Write/run registry DB tests: foreign city pair fails FK, unauthorized writes fail, retries are idempotent, changing a city parent identity is rejected, label updates do not rewrite published product snapshots. Run `npm run db:generate`, discovery unit tests and `npm run test:integration -- tests/integration/souvenir-discovery.test.ts tests/integration/retail-migration.test.ts`; expect exit 0. Commit schema/registry/helpers/tests.

## Task 3: Verified delivered-buyer rating writes and abuse control

**Schema contract:** ProductRating(id cuid, productId, userId, qualifyingOrderId, score, version default1, createdAt, updatedAt), unique userId/productId, CHECK score 1..5, restrictive product/user references. Add PhysicalOrder unique id/userId and bind rating orderId/userId to it; bind orderId/productId to PhysicalOrderItem's composite identity. The references prove owner/line identity; trusted delivery evidence is still a transactional rule. ProductRatingThrottle(userId primary key, windowStartedAt, attempts) has one bounded row per account, not unbounded request rows.

**Interfaces:** `RatingWriteInput={score:number;expectedVersion:number}` with version0 meaning create; positive means CAS edit. `RatingActor={id:string}` from trusted active session. `RatingAccess={canRate:boolean;reason:'SIGN_IN'|'NOT_DELIVERED'|'UNAVAILABLE'|null;myScore:number|null;version:number}` exposes no order/user IDs. `RatingService.access(actor,productId): Promise<RatingAccess>` and `.save(actor,productId,input:unknown): Promise<{score:number;version:number}>`; repository resolves the qualifying order itself, never trusts a submitted orderId.

- [ ] Write failing tests: paid-only/shipped-only/another-user/wrong-product/inactive-account/unpublished-product attempts fail; actual delivered and completed purchases succeed; repeat purchase does not add a vote; stale edits fail. Literal scores 0,6,1.5 and string payloads fail strict validation.
- [ ] Run new rating unit and DB tests and observe RED. Implement strict boundary input, service and repository. Lock active user first (compatible with privacy/order paths), qualifying order and referenced product deterministically, then rating; reread eligibility after locking. Creation uses unique identity and edit CAS. Record trusted delivery from DELIVERED/COMPLETED plus audited delivery history, not a tracking string or client flag. Keep historical delivery proof for already valid votes; a later refund does not delete it.
- [ ] Implement the missing persisted limiter: at most 10 authenticated attempts per user per 60-second server-clock window, across products. Consume in a committed user-serialized transaction before expensive write validation; a rejected write still consumes its attempt. Reset the single row on window rollover; never use an in-process-only counter. Fail closed with controlled RATE_LIMITED/temporarily-unavailable feedback; no raw DB errors. These are operational defaults proposed by this plan, not claimed as an existing mechanism.
- [ ] Add real DB concurrent-create/edit, qualifying-order ownership FK, deletion/write and delivery/write interleaving tests. Add clock-injected limiter tests for the tenth/eleventh attempt, rollover and two workers sharing the last slot. Do not fake delivery by user-editable form input.
- [ ] Run `npm test -- src/modules/ratings` and `npm run test:integration -- tests/integration/retail-ratings.test.ts`; expect exit0. Commit `feat: add verified delivered-buyer product ratings`.

## Task 4: Batch summaries, exact ranking and privacy

**Interfaces:** `RatingSummary={sum:string;count:number;average:number|null}`; integer sum is serialized decimal, count must be a nonnegative safe integer. `RatingSummaries={status:'ready';byProductId:Record<string,RatingSummary>}|{status:'unavailable'}`. `readRatingSummaries(productIds:readonly string[]): Promise<RatingSummaries>` batches aggregate queries over active-user ratings. `RatingQuery={minRating?:number;sort:'default'|'rating'|'rating-count';invalid:boolean}` and `parseRatingQuery(input:Record<string,string|string[]|undefined>):RatingQuery`. `RatedCatalogResult={status:'ready';items:PublicProduct[];ratingsAvailable:boolean}|{status:'invalid'|'unavailable'}`; `rankRatedProducts(products:readonly PublicProduct[],summaries:RatingSummaries,query:RatingQuery):RatedCatalogResult` never silently reinterprets unavailable scores as zero. With default/no score filter and unavailable summaries, retain products with ratingsAvailable=false; with active rating filtering/sorting, return unavailable and render controlled feedback, not a zero-product result.

- [ ] Write failing ranking tests with hand-derived cases: scores [5,4,3] -> sum12,count3,average4; editing 3 to1 -> sum10,count3; unrated -> average null; sum79/count20 displays4.0 but fails minRating4; exact-ratio ties prefer more votes then product ID. Repeated/unknown sort and malformed minRating fail. Default keeps existing catalog order; unrated products sort last for score-based sorts.
- [ ] Run tests and observe RED. Implement BigInt cross-multiplication for comparisons/minimums and exact integer rounding to one decimal. Do not sort/filter using rounded display values. No per-card queries or denormalized counter updates that can drift.
- [ ] Add DB aggregation tests, including two accounts, edited votes, refunded delivered order preserving its genuine rating, and deleted accounts excluded. Aggregation errors return unavailable with sanitized observability, not an empty summary map. For an active rating filter with unavailable data, render a service-unavailable state without a zero-product claim; without rating filters retain products but omit scores.
- [ ] Extend privacy export with the user's rating records and evidence references in the private export only. Under the existing user lock, deletion/anonymization prevents subsequent writes; public aggregates exclude deletedAt accounts immediately. No extra disclosure of order/shipping information. Add controlled privacy/write race tests.
- [ ] Run rating ranking unit tests and `npm run test:integration -- tests/integration/retail-ratings.test.ts tests/integration/rating-privacy.test.ts tests/integration/privacy.test.ts`; expect exit0. Commit summaries/ranking/privacy integration.

## Task 5: Shopper rating entry, catalog controls and truthful SEO

**Interfaces:** New server `ProductRatingPanel({productId})` reads session/access and summary, renders client `RatingForm({productId,initialScore,version})`. `RatingFormState={status:'idle'|'success'|'error';score?:number;version?:number;code?:'VALIDATION'|'FORBIDDEN'|'AUTH_REQUIRED'|'NOT_DELIVERED'|'UNAVAILABLE'|'CONFLICT'|'RATE_LIMITED';fieldErrors?:Record<string,string[]>}`. New server action `saveProductRating(productId,previous,data): Promise<RatingFormState>` authenticates on every invocation and calls Task 3 service. Form state exposes only controlled code/score/version/errors; no raw diagnostic or qualifying order ID. `RatingSummaryView({summary})` renders «هنوز ارزیابی نشده» when count0.

- [ ] Write failing rendered/action tests: accessible five radio choices, ownership/session checks, retained score after errors, conflict reload path, no optimistic fake success, no personal identifiers. Test real summaries/unknown-source rendering, combined category/rating filter state and omission of fake aggregateRating.
- [ ] Run focused tests and observe RED. Implement radio/keyboard-based star selection, pending/feedback, anonymous login link, explanation for ineligible purchases and no Admin override. Revalidate both affected store lists, detail and delivered order entry after successful mutation.
- [ ] Wire batch summaries into Travel Shop and Souvenir cards/details, minimum-score/sort GET controls and parse boundaries. Keep legacy query callers backward-compatible. Do not add ratings to Jeweli/Collections as unrequested scope. Structured data gets only ready nonzero genuine aggregates; minimum-score filtered pages retain existing noindex/canonical policy.
- [ ] Add «ارزیابی محصول» links from the owner's delivered/completed order lines to the currently published product path plus #product-rating; do not expose the order's private evidence through the URL. Preserve existing order controls/totals.
- [ ] Run rating presentation/actions, product SEO, catalog/commerce page unit tests and focused DB suites; expect exit0. Commit shopper UI/SEO.

## Task 6: Published souvenir provenance and four entrance filters

**Interfaces:** Extend souvenir draft input with optional `discovery:SouvenirDiscoveryInput`; published definition carries `discovery:SouvenirDiscoverySnapshot` with trusted registry display names. Keep input and snapshot types distinct so client-supplied names are rejected. Preserve absent discovery in legacy snapshots. `SouvenirEntrance='local'|'craft'|'organic'|'homemade'`; `SouvenirQuery` adds entrance/province/city and Task 4 rating fields while retaining legacy category/destination. New `parseSouvenirDiscoveryQuery(input)` validates single bounded IDs/entrance and rejects unsupported geography on organic/homemade.

- [ ] Write failing tests for two-entrance and organic+homemade overlap, missing legacy geography, inconsistent/unknown IDs, invalid entrance, repeated keys, legacy category/destination composition and private draft provenance remaining invisible. Prove registry renames do not mutate published snapshot labels.
- [ ] Run tests and observe RED. Wire provenance persistence, snapshot builder and publication checks through existing product repository. Resolve city/province display names from the registry inside the transaction; lock/revalidate references before publication. Preserve legacy publication behavior unless an operator explicitly assigns new local/craft membership.
- [ ] Add dependent admin fields/organic evidence feedback via SouvenirDiscoveryFields. Changing province clears incompatible city; rejected requests preserve the rest of the form. Local/craft publication requires full geography; VERIFIED requires evidence. Store food safety/authenticity and organic flags separately.
- [ ] Render the four requested entrances in the exact order, using existing independent souvenir theme and maker/origin story. Derive geographic options from published eligible snapshots; enforce city-to-province relation and explicit unknown/inconsistent filter states. Empty registry/data is an honest state, not an invented country list.
- [ ] Preserve existing category/destination filter URLs and product IDs/stock/price; expose legacy filters without turning them into extra primary entrances. Organic entrance includes CLAIMED and VERIFIED products, with distinctly worded badges and no false certification. Ratings combine through Task 4 selection and Task 5 controls.
- [ ] Run souvenir domain/form/catalog/detail/navigation/SEO tests and `npm run test:integration -- tests/integration/souvenir-discovery.test.ts tests/integration/product-publication.test.ts tests/integration/retail-eligibility.test.ts`; expect exit0. Commit provenance/discovery UI.

## Task 7: Whole-flow verification and delivery

- [ ] Run `git diff --check`, `npm test -- --maxWorkers=2`, `npm run typecheck`, `npm run lint`, `npm run test:integration -- --maxWorkers=1` sequentially as needed to avoid worker/seed contention. Read actual results/exit codes. Existing suite baseline is 377 unit and104 DB tests; new counts must be recorded, not assumed.
- [ ] Run `npm run build` with explicit local build-only environment configuration and identified disposable DB, never leaking secrets. Do not mistake missing build credentials for passing code validation. Do not change lockfile/dependencies to suppress unrelated advisories.
- [ ] On an identified disposable environment, prove product -> cart -> local order/payment -> authorized delivery -> rating -> edited aggregate/filter. Use labeled QA fixtures only; archive temporary products after evidence and restore test-only registry/ratings as appropriate without touching owner data. Verify standalone shopping works after removing any narrative link; Jeweli retains its gate.
- [ ] Author `tests/e2e/retail-ratings.spec.ts` for desktop/mobile/RTL rating radios, eligibility feedback, dependent origin controls, filter preservation, error/unavailable states and order entry. Execute only if browser policy grants access. No alternate browser/CLI/CDP workaround after a security denial; mark blocked tests and missing screenshots explicitly.
- [ ] Request one fresh whole-branch read-only review per Native execution skill, covering the five Review Focus items and ledger rulings. Fix accepted Important/Critical findings once with RED→GREEN regression tests plus green suite; record deferred minors. Do not dispatch redundant implementer/reviewer agents per task.
- [ ] Produce `docs/implementation/retail-ratings-souvenirs-v0.1.0.md` with changed files, migration/provisioning evidence, exact tests, local links, approvals, review fixes, blocked visual checks and remaining launch limitations. Preserve earlier reports/IDs and unrelated edits; no project-wide audit/readiness or Frozen claim.
- [ ] Commit feature-specific work. Keep the isolated branch unless the owner separately authorizes integration; no remote push, original-database changes, real payment, supplier onboarding or deployment inferred from plan approval.

## Self-review and execution handoff

Spec coverage: independent commerce Task1; registry/additive compatibility Task2; rating ownership/delivery/write/rate-limit Task3; privacy/summary/ranking Task4; shopper/SEO/order-entry Task5; four souvenir entrances and publication isolation Task6; end-to-end evidence/review/limits Task7. Every Review Focus condition has named assertions in its owning task. Persisted limiter is the only factual correction to the spec's original implementation assumption; its proposed 10-per-60-second setting is explicitly presented for approval here.

Native execution preference is preserved. Await this written-plan approval, then use superpowers:executing-plans without further routine per-task approval prompts. Any actual production/irreversible/security-sensitive action still requires its own authority.
