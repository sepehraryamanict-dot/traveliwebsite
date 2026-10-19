# Public retail, verified-buyer ratings and Iranian souvenir discovery

Version: 0.1.0
Date: 2026-10-19
Baseline: 574a9ac, codex/home-navigation-redesign.
Status: Written design approved by owner on 2026-10-19. Implementation plan awaiting review; product code and database unchanged.

## 1. Intent, scope and approval record

Build genuine public retail capabilities for Travel Shop and Souvenirs using the existing shared cart, stock, checkout and order infrastructure. Add authentic purchaser ratings, rating-based discovery, and four souvenir entrances supporting small, local and home businesses in Iran. Retain the independent storefront identities. Do not build another payment engine or pretend local test payments are production sales.

Only the following policy choices have explicit owner approval in the current conversation:

| Local decision reference | Owner decision | Approval evidence | Boundary |
| --- | --- | --- | --- |
| retail-verified-delivery-rating | Only the buyer of a delivered order can rate its product | Owner: «اولی یعنی خریدار سفارش تحویل شده» | Travel Shop and Souvenirs; no admin-created ratings or ratings from merely paid/shipped orders |
| retail-independent-purchase | Remove the published Experience association as a prerequisite for purchase | Owner answered «بله» to the explicit removal proposal | Travel Shop and Souvenirs only; all other availability and payment protections remain |

These descriptive local references do not allocate or replace canonical DEC-P0 IDs. The historical DOCX Decision Log is not modified. The owner subsequently approved this entire written design on 2026-10-19. Technical execution awaits approval of its implementation plan; approval does not authorize production rollout or real payments.

## 2. Evidence from the current code

- `src/modules/commerce/infrastructure/eligibility.ts`: product publication integrity, positive approved price, currency, stock, production sample exclusion and published Experience linkage currently determine cart availability.
- Travel Shop and Souvenir product detail routes already render `PurchaseControl`. Cart, PhysicalOrder, PhysicalOrderItem, reservation, verified payment-event and fulfillment infrastructure exist. `purchase-control.tsx` still contains old copy saying final ordering is unavailable; runtime-aware copy must match actual capability.
- `src/modules/commerce/infrastructure/checkout-runtime.ts`: production financial policy/provider is intentionally not inferred; local provider is not a production gateway.
- `PhysicalOrderOperation` and its audited fulfillment events represent PAID -> PROCESSING -> PACKED -> SHIPPED -> DELIVERED -> COMPLETED. `PhysicalOrderItem` identifies the actual purchased product. Tracking alone is not delivery proof.
- `SouvenirProfile` contains destinationSlug/name, maker, originStory, productionMethod, kind and authenticity/food information. Destination is not a normalized city/province pair. No rating persistence or product rating aggregate is present.
- Existing souvenir categories are handcraft, food and gifts. Existing filter URLs and immutable product snapshots must not be rewritten or dropped.

## 3. Chosen architecture and alternatives

Extend the shared commerce eligibility boundary, add a focused ratings module keyed by stable product/user identity, and extend published souvenir provenance with geography and independent characteristics. Reject a disconnected cart/order/rating implementation because it duplicates ownership and stock truth. Reject treating organic and homemade as mutually exclusive product types because a local handmade food product can be both. Do not add a seller marketplace, supplier payouts, product variants, review text/moderation, recommendation algorithm or new payment provider to this slice.

This is one retail increment with distinct implementation units: sale eligibility, rating ownership/aggregation, souvenir provenance/discovery and their shared presentation. Each must have separate tests and commits; shared cart/order correctness remains authoritative.

## 4. General sale and order flow

For TRAVEL_SHOP and SOUVENIR_SHOP, remove only the Experience-link condition. A published narrative remains useful editorial content, but unpublishing one must not disable an otherwise eligible product in these two shops. JEWELI keeps its current linkage requirement because no change was requested or approved for it.

Preserve published revision identity/storefront/SKU/slug checks, positive settlement-currency price, available stock, server-calculated totals, sample exclusions in production, reservation expiry, CAS, verified payment callbacks, idempotency, owner-scoped orders and authorized fulfillment/refund controls. Never make the client or a rating determine sale eligibility. Keep cart mutation and checkout revalidation consistent; no one-layer UI-only bypass.

Reuse the existing end-to-end local order/payment/fulfillment path and demonstrate it using explicitly disposable fixtures. Update purchase and checkout copy to distinguish cart eligibility, development checkout and unavailable production checkout. A real production purchase requires the existing provider/policy boundaries to be supplied and approved; do not select a gateway, invent tax/shipping/refund terms or expose a local success button in production. This approval does not authorize money movement, real orders, vendor connections or production deployment.

## 5. Verified-purchaser rating contract

Rating is an integer 1–5. One rating per active user/product, editable by its owner; buying the same product again does not create a second vote. Identity is the stable product ID, not slug, category or revision ID. Eligibility must be established on the server from a line in the same user's order and trusted delivery/completion evidence. Merely paying, shipping, adding to cart or submitting another user's order ID is insufficient. Admin role does not confer a purchaser vote.

Use a new ProductRating record with id, productId, userId, qualifyingOrderId, score, version and timestamps; unique userId/productId, score CHECK 1..5 and restrictive identity references. The repository validates the qualifying order line, ownership and delivery evidence transactionally; database references alone do not prove this business condition. Qualifying order/product IDs are internal evidence, never public response fields. No free-text review or public buyer identity is added.

Create/edit operations require authenticated active-user authorization, strict input bounds, CSRF/origin protections, rate limiting, optimistic version checks, deterministic lock ordering and audited mutation. Planning inspection found no reusable application rating limiter; the plan therefore proposes a bounded persisted limiter rather than claiming an existing one. Concurrent submissions must not create duplicate votes or corrupt totals. Archived/unpublished products do not accept a new rating; existing ratings remain tied to their historical product and become visible again only with a public product. A legitimate existing rating is not silently deleted just because a product is temporarily unpublished or a later refund occurs; negative feedback must not be erased as a refund side effect. Any future change to this policy requires explicit approval.

Public totals derive only from eligible stored scores, excluding deleted-account contributions. Extend the existing account privacy export with the user's ratings; account deletion must immediately prevent rating writes and exclude that account from public aggregates, consistent with existing anonymization and audit-retention mechanisms. Do not expose account/order/shipping information through aggregates, errors or logs.

## 6. Aggregates, ranking and presentation

Expose live rating summaries separately from immutable product editorial snapshots: score sum, count and derived average. Read summaries in batches for the page/product IDs, not one query per card. Use a consistent source for displayed summaries, minimum-score filtering, order and structured data. A missing/failed rating source is not a fabricated zero or an empty product catalog; show a controlled unavailable state and avoid claiming an aggregate.

Display average to one decimal and total ratings on cards and details. With no ratings, show «هنوز ارزیابی نشده» rather than 0/5. Minimum-rating filter accepts a single integer 1–5 and excludes unrated products. Sort choices are existing/default ordering, highest average, and most evaluations. Highest average sorts using exact sum/count comparisons, then count descending, then stable product ID; unrated products sort last. Do not introduce a Bayesian popularity formula under the label of average rating.

Filter against unrounded averages, never display rounding or client input. Reject malformed/repeated/unknown query options without falling back to a different filter. Combine rating filters with existing category and souvenir geographic selection. Retain filter state while sorting and provide clear/reset and honest empty states. Star controls need accessible labels, keyboard operation, pending/error/success feedback and a sign-in/eligibility explanation. Add a direct rate-product entry from delivered order items.

Only genuine nonzero aggregates may appear in Product structured data; omit aggregateRating when none exists or the source is unavailable. Add no fabricated buyers, stars, counts or seeded ratings to the live preview.

## 7. Souvenir entrances and provenance

Show four primary entrances, in owner-requested order: سوغات محلی, صنایع دستی, محصولات ارگانیک, محصولات خانگی. Model local/craft merchandising membership and organic/homemade characteristics independently so a product can legitimately appear in multiple entrances. Keep one existing product/category identity; do not duplicate products, prices or stock to achieve overlap.

Add an explicit published souvenir discovery profile: entrance membership, provinceId/cityId, homemade designation, and organic designation/evidence status. Organic can be NOT_CLAIMED, CLAIMED or VERIFIED; a VERIFIED claim requires recorded evidence and normal editorial publication review. Distinguish «معرفی‌شده به‌عنوان ارگانیک؛ تأیید نشده» from a verified badge. No uploaded document or unverified claim is itself a certification. Keep existing authenticity and food information separate: organic status is not proof of cultural authenticity or food safety.

Province/city are origin/production geography, not the shopper's shipping address. Use a normalized operator-managed Province/City registry with stable IDs and a city-to-province constraint. Admin selection of a city requires its parent province; changing province clears an incompatible city. Validate this server-side before accepting draft data and again on publication. New local/craft entrance membership requires both geographic values before publication, but incomplete drafts are allowed.

No authoritative nationwide geography dataset is bundled or claimed in this proposal. The operator can configure verified entries and their source; the interface must support the supplied entries now rather than invent a complete list. Legacy destinationSlug/name remains a distinct compatible filter; do not infer province/city from ambiguous destination text. Existing published products remain browseable with «مبدأ جغرافیایی تکمیل نشده» until explicitly enriched and republished. Do not force a migration of old snapshots or silently declare every food item organic/homemade.

City/province controls appear for local souvenirs and crafts; city choices depend on province and are derived from published, eligible provenance. Unknown or inconsistent pairs return explicit invalid-filter feedback. Unsupported geography on organic/homemade entrances is not silently ignored: provide an explanation/reset rather than a misleading active chip. Existing destination/category URLs remain supported as legacy filters and may combine with the new entrance selection if the combination is valid. Organic/homemade pages retain maker and origin storytelling even though they do not expose these geography controls in this slice.

## 8. Editorial publication and compatibility

Extend product draft input, admin form, provenance persistence and ProductRevision definition together. Public entrance membership/geography/organic/homemade information comes from approved published snapshots only. A draft change of city, organic evidence or homemade designation must not change current public filters/badges before republishing. Revalidate both storefront catalogs and affected product/aggregate projections after successful publication or withdrawal.

Use additive migrations, preserve existing IDs, category slugs, product URLs, old revisions and orders. Legacy profiles without new fields remain valid public legacy records with explicit missing data, not invented defaults asserting a new commercial claim. Provisioning is repeatable/audited and never deletes omitted categories or reassigns products automatically. Owner/production database changes need separate authority; start on disposable test/preview data only.

## 9. Affected code boundaries

Primary areas: Prisma schema/new migration; commerce eligibility and purchase/runtime copy; new ratings domain/repository/actions/components; product published projections and query validation; Travel Shop catalog/detail and cards; souvenir input/provenance/repository/form/filter/catalog/detail/navigation; geographic registry/provisioning/admin controls; delivered order presentation; privacy export/anonymization integration; Product SEO data and focused regression/integration tests.

Preserve Jeweli's current sale policy, all collection behavior, independent store palettes and account/cart/order URLs. Historical documents are not rewritten; this design records the narrow new policy override with owner evidence. Prior browser-policy limitations remain in force unless the product grants new access; do not bypass them through another browser/CLI/CDP.

## 10. Acceptance and explicit non-claims

- Prove Travel Shop/Souvenir can add and order without a narrative while Jeweli retains its old gate; show unpublished/invalid-price/no-stock/production-sample/unsupported-provider checks still fail safely.
- Exercise local cart -> order -> payment verification -> authorized delivery -> rating; paid-only, shipped-only, other-owner, deleted-user, wrong-product, duplicate and stale/concurrent rating attempts must fail as specified.
- Verify exact average/count after create/edit, null average for no votes, rational sorting/ties, minimum-score boundaries, malformed input, combined filters and absence of fake structured-data ratings.
- Verify all four souvenir entrances, overlapping membership, normalized city/province validation, legacy compatibility and draft-to-public isolation. Unverified organic claims must never become verified badges.
- Verify privacy export/deletion and concurrency with existing account/order locks; error feedback must not leak private IDs or database diagnostics.
- Run unit/integration/typecheck/lint/build and existing cart/payment/order/refund/collection regressions; visually verify desktop/mobile, RTL, star keyboard controls and dependent filters when browser access is available. Record blocked/unexecuted checks honestly.
- Deliver versioned change/evidence report. No claim of production gateway readiness, nationwide geographic completeness, marketplace/supplier settlement, project-wide audit completion or Frozen status follows from this increment.

## Change log

- 2026-10-19 / 0.1.0: Initial written design. Recorded the two explicit owner approvals above; all remaining implementation proposals await written-spec review. No product code, database, payment provider, historical DOCX or canonical DEC-P0 record changed.
- 2026-10-19: Owner approved the written design. Planning corrected the unsupported assumption that an application rating limiter already exists; the plan specifies its implementation for owner review. No product code/database changes.
