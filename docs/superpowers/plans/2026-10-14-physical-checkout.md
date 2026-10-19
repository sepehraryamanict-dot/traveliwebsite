# Physical checkout implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL superpowers:executing-plans. Owner-selected Native inline, TDD, commit after each task, one fresh whole-branch final review.

**Goal:** A shopper can review shipping/prices, reserve available products, and settle or cancel a local order safely.
**Architecture:** Separate immutable PhysicalOrder/PhysicalOrderItem/PhysicalPaymentEvent, existing Stock counters and PaymentProvider port, server-derived quote and optimistic review digest. Subscription orders unchanged.
**Tech Stack:** Installed Next16/React19/Prisma6/PostgreSQL/Zod4/Vitest5/Playwright1, no new dependencies.
**Spec:** docs/superpowers/specs/2026-10-14-physical-checkout-design.md

## Global Constraints
- Existing owner preview/data preserved; additive migration10; no reseed/reset.
- Cart20 lines, qty1â€“99; money canonical bounded strings; 15-minute reservation; server-owned prices/policies/identity.
- Local-only simulation disabled in production; late success is REFUND_REQUIRED, never a completed refund.
- Owner→Journey→Experience→Product→Stock lock order; sorted IDs; no external calls in transaction.
- Immutable financial evidence, minimal shipping data, private noindex pages, fresh guards and strict forms.

## Review Focus
- Last-unit checkout and duplicate requests/events cannot oversell/double allocate (Task2).
- Stale prices/cart/publication reject without destructive cart changes (Task2).
- Expiry/cancel/deletion versus successful payment cannot strand or consume released stock (Task2).
- Another user, forged amount/status/role or production simulation cannot settle an order (Tasks2/3).
- Mobile/keyboard/form failures preserve recipient input and never log private address (Task3).

### Task1: Checkout input and review contracts
Files commerce/domain/{checkout.ts,checkout.test.ts}.
Produces shippingAddress, checkoutCommand validators; quoteDigest(quote,cartVersion) and requestDigest(command) canonical SHA256; localCommercePolicy configuration.
- [x] Write tests for bounded shipping/forged fields, quote change and address-sensitive replay keys, policy validation; missing checkout module RED observed.
- [x] Implement strict contracts using quoteCart/DevelopmentCommercePolicy; all178 units/51files and tsc noEmit passed; commit.

### Task2: Durable orders, stock reservations and verified settlement
Files prisma/schema.prisma, migrations/202610140002_physical_checkout/migration.sql; commerce/infrastructure/checkout.ts; privacy/service.ts; tests/integration/physical-checkout.test.ts, operations/restore.test.ts; scripts/commerce-expire.ts.
Produces PhysicalCheckoutRepository.review(userId), confirm(userId,input), read(userId,id?), cancel(userId,id), settle(provider,raw,signature), expire(now). Exposes transaction helper releasePendingPhysicalOrders(tx,userId,now) for privacy deletion. Read DTO strings, never raw bigint to UI.
- [x] Native missing repository RED; additive SQL checks/FKs/immutable snapshots; last unit, idempotency mismatch, price/publication drift, release/expiry/late success, deleted-owner evidence and privacy export GREEN5.
- [x] Independent generate/typecheck/lint0, native12 (physical5/cart5/privacy2), all178units; cold restore1 including ten migrations and paid physical snapshot/event/committed stock passed. Existing migration checksums preserved; commit.

### Task3: Guarded checkout and receipts
Files app/fa/checkout/{page.tsx,actions.ts}; app/fa/account/orders/{page.tsx,[id]/page.tsx}; components/commerce/checkout-form.tsx; commerce/infrastructure/checkout-runtime.ts; cart/page.tsx, seo/route-policy.ts; focused action/render tests and e2e/physical-checkout.spec.ts.
- [x] Missing UI module/cart checkout link RED, production receipt visibility RED, expired receipt/continuous worker RED; guards/forms/receipts and local simulation implemented. Browser2 passed including another-owner404, stale-price retained address, actual quote-refresh link, cancel and paid receipt. Native18 (physical11/cart5/privacy2), restore1, all183units, generate/typecheck/lint0 passed in independent installation.
- [x] Four genuine CMS-audit deadlocks RED (checkout/deletion/stock/cart); owner FOR NO KEY UPDATE retains serialization and permits FK KEY SHARE, all four GREEN within native18. Explicit textarea label remains queryable after retained validation state; conflicted quote refresh uses full document navigation.
- [x] Exact owner cold backup .local/backups/physical-checkout-before-1792004434324; migration10/generate0; all preexisting table hashes/counts unchanged, preserved=true; same preview/PG resumed with expiry worker, no seed/reset. Commit follows; final smoke/evidence belong to Task4.

### Task 4: Final review and acceptance
- [x] One fresh whole-branch Native review; Important shipping-loss fix RED to GREEN without re-filling; all183 units and browser2 passed, followed by the complete clean gate. Minor history pagination deferred.
- [x] Fresh clean13 stages exit0: npm ci/generate/lint/typecheck,183 units,52 native,restore1,all39 browser tests/17 files/5 batches and production build. All308 executable inputs match; fresh mobile images inspected; owner smoke7 passed. Evidence/progress/runbook updated; local acceptance commit.
