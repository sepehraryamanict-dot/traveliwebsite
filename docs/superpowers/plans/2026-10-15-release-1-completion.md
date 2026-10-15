# Release1 Photo and Account Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline, task-by-task (owner-selected Native). TDD and commit each task; one final whole-continuation reviewer.

**Goal:** Finish simple licensed photography sales/delivery and the unified owner account, then verify all local Release1 software.

**Architecture:** Photo aggregate inside Commerce shares exact-money policies and existing provider ports; Gallery remains the media/publication domain. Explicit immutable acquisition evidence and controlled original delivery remain independent from membership viewing. Unified owner pages connect existing membership/physical commerce/privacy with new photo purchases.

**Tech Stack:** Installed Next16.3.8/React19.3, strict TS, Prisma/Postgres, Vitest/Playwright; no new provider SDK/dependency.

**Spec:** docs/superpowers/specs/2026-10-15-release-1-completion-design.md

## Global constraints
- Base7c9c7c2, branchcodex/release-1-completion, existing checkout and independent test installation; never seed/reset owner DB.
- Persian/RTL,white,#5ee6ed,#f579d8,#fbc448. Published snapshots only in public DTO/SEO; original keys never public.
- Shared PaymentProvider/RefundProvider,money,DevelopmentCommercePolicy; integer positive amounts≤9223372036854775807,ISO3/single configured settlementIRR. Development zero tax/shipping is explicit and replaceable.
- Native inline TDD/commits; original owner direction overrides repeated approval gates. Read installed Next guides for routes/forms/metadata/download before code.
- One additive migration12; owner-before/after table fingerprints and cold backup before deployment. Runtime requires nonproduction/PAYMENT_PROVIDERlocal for simulations.

## Review Focus
- Membership expiry/offer withdrawal after confirmation must not silently rewrite paid rights or leak originals to a viewer without a license.
- Duplicate purchase/callback and rejected/refunded repurchase must retain history and at most one active owner/offer right.
- Provider success followed by process/database failure, including the earlier physical Minor, must remain replayable without duplicate financial or stock effects.
- Slow/failing storage with concurrent deletion/refund must not emit unauthorized bytes or consume first download on failure.
- Cursor tampering/equal timestamps and revoked roles during action must remain owner-scoped and controlled.

### Task 1: Photo command, price, rights and original-storage ports
Modify src/modules/commerce/domain/pricing.ts to extract shared quoteSubtotal without changing quoteCart output. Files create src/modules/gallery/commerce-domain.ts and .test.ts; original-storage.ts and .test.ts. Add strict definition/commands, canonical digest/snapshot and shared exact-money photo quote; explicit nonexclusive sample policy. Define OriginalStorage/candidates with exact allowlisted private keys and deterministic distinct local originals; pure download/refund eligibility rules. Reuse payment/refund ports, not duplicate signatures.
- [ ] Write missing-module RED for overflow/foreign currency/unknown fields, frozen digest changes, membership versus purchase download and post-download refund denial, unknown/path-like storage keys.
- [ ] Run focused Vitest and inspect RED; implement minimal ports/policy and GREEN.
- [ ] Run all units,typecheck/lint in independent installation; commit. Native task-done records actual gate.

### Task 2: Durable photo publication aggregate and schema
Modify prisma/schema.prisma; add prisma/migrations/202610150002_photo_licenses/migration.sql. Create src/modules/gallery/photo-offers.ts and shared photo-locks.ts. Add PhotoOffer/PhotoOfferRevision,PhotoOrder/PhotoPaymentEvent,PhotoLicense,PhotoRefund schema with FKs, version/money/state checks, immutable financial/revision/provider evidence and partial ACTIVE-license uniqueness. Do not change old GalleryItem viewing behavior. Explicit Admin creation may create selected allowlisted original MediaAsset only.
- [ ] Real PostgreSQL RED for guarded create/workflow/CAS, draft/published snapshot separation, private-original validation, immutable revision/FK and fresh revoked Admin.
- [ ] Implement publication repository with user-before-offer locks and strict projections; GREEN.
- [ ] Update migration-count restore assertion12, add published photo revision/assets to cold fingerprints; run native publication,allunits,typecheck/lint,restore and commit.
Tests tests/integration/photo-offers.test.ts; tests/operations/restore.test.ts.

### Task 3: Immutable digital purchase, license, download and refund
Create src/modules/commerce/infrastructure/photo-checkout.ts,photo-download.ts,photo-runtime.ts; tests/integration/photo-commerce.test.ts. Reuse PhotoOffer repository projections/shared lock protocol and PaymentProvider/RefundProvider. Add a tx-aware entitlement helper in membership infrastructure using existing subscriptionGrantsAccess. Modify privacy/service.ts for photo export/deletion. Add protected download Route Handler src/app/api/photos/licenses/[id]/download/route.ts.
Additional Task3 boundaries: shared domain/history-cursor.ts codec, production-guarded api/webhooks/photo-payment/route.ts and runtime/download route unit tests. Speculative HEAD/prefetch requests do not issue originals. The ledger defines issuance semantics and API-client origin cost.
- [ ] Native RED for exact quote/conflict/forged amount, owner/duplicate/replay, active-right uniqueness/refunded repurchase, late/deleted success compensation and immutable snapshots.
- [ ] Implement idempotent review/confirm/settle, paged owner reads, cancel/expiry, license grant and full-before-first-download reviewed/verified refunds; provider work outside DB locks. GREEN.
- [ ] RED for storage outage(no download consumption), membership-only IDOR, refunded/deleted access and download/refund race; implement pre-read and final guard with private attachment headers; GREEN.
- [ ] Extend cold restore to owned license/original references and approved photo refund resume. Run all native photo cases,units,restore,type/lint; commit.

### Task 4: Publish, buy and receive a photo license in Persian
Create Admin /fa/admin/photos{/[id]} and /fa/admin/photo-orders{/[id]} pages/actions; public /fa/gallery/[id], update gallery page; owned /fa/account/photos/[id] and /fa/account/licenses. Add small photo forms/status components with bounded retained state and client readiness. Runtime selection fails closed in production. No original URL/key in any public page/JSON/log.
- [ ] Action/page RED for guests, forged price/owner, stale publication/quote, pending versus verified payment/refund, production simulation guard; implement GREEN.
- [ ] Browser tests/e2e/photo-licenses.spec.ts uses only disposable fixtures: Admin publishes private sample, member purchases, paid license appears/download works, other owner/VIP-only original denied, refund-before-download revokes once. Verify retained conflict input and mobile keyboard/no overflow/screenshots. No raised timeouts/skip.
- [ ] Run focused UI/native/browser,allunits,type/lint; owner backup/migration12/client generation with all prior table fingerprints preserved, no seed; smoke private/public routes; commit.

### Task 5: Unified account, profile and older purchase navigation
Create account dashboard/profile service/shared account navigation; modify public navigation to account entry and account orders page with owner-filtered20-row keyset page API. Preserve old PhysicalCheckoutRepository.list API. Add photo receipts/licenses paging, bounded cursor codec and fresh subscription summary. Do not invent auto-renewal/cancellation/commercial policy.
- [ ] RED for profile guest/ownership/deletion, invalid cursor, equal timestamps/multiple pages and another owner's records; implement owner lock, safe profile update and scoped pagination GREEN.
- [ ] Browser account dashboard→membership→physical/photo history→license/download→privacy with keyboard/mobile and current nav. Verify metadata stays private and old first-user routes still work.
- [ ] Focused native/UI/browser,allunits,type/lint; commit.

### Task 6: Final reliability and Release1 acceptance
Add the deferred physical after-provider-success/before-DB-apply fault-injection regression and verify retry identity/once-only stock. One fresh final reviewer of7c9c7c2..HEAD with this spec/plan/ledger and Review Focus; re-grade and one TDD Important fix pass, minor ledger.
- [ ] Every review fix RED→GREEN,wholeunits GREEN; record all declined scopes as costed Rulings.
- [ ] Fresh verify:clean installation includes generation,lint,typecheck,allunits,allnative,coldrestore,every discovered browser spec exactly once and production build. Inspect fresh mobile images and source equality.
- [ ] Owner deployment/smoke preserved; report real counts/commit/evidence,remaining external launch inputs,dependency/cold-start limits. Mark local Release1 construction100% only after all selected requirements/gates pass.
- [ ] Commit reports/evidence,task-done; archive this Native workspace and delete only this exact plan folder after path safety checks. Retain local branch; no push/merge/publish.
