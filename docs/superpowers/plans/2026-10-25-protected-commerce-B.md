# Protected Commerce — Package B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans, inline task-by-task. Owner review required before implementation. Execute after the required package A contracts exist; no mock public provider attribution.

**Goal:** Implement supplier fulfillment, buyer protection, post-shipment disputes/returns, a reconciled ledger and Eli-approved payouts using explicit local-test adapters, without live money movement.

**Architecture:** Retain PhysicalOrder as immutable parent receipt; add partner allocations/shipments and item-level protected-policy claims. Append-only balanced ledger/outbox owns payout obligations; buyer payment verification and seller payout are separate contracts. Existing legacy refunds remain readable and cannot double-refund protected lines.

**Tech Stack:** Existing TypeScript/Prisma/PostgreSQL, Next.js UI, Vitest/Playwright; no external payment SDK in domain code.

**Spec:** `docs/superpowers/specs/2026-10-25-curated-partners-protected-commerce-design.fa.md` v1.0.0. Depends on `2026-10-25-curated-partners-A.md` service/publication/ownership contracts.

## Global Constraints

- No real payment, banking, provider selection, account adoption, seed/reset, push/merge or production release. No personal-account/escrow legal capability assumption.
- Base protection is universal; no buyer protection checkbox/deposit fee. Seller early payout requires explicit qualification and funded risk coverage, never rank alone.
- Only active configured Eli approves seller payout. Dispute/return/refund decisions require an explicitly assigned active `Finance Admin`, not a general Admin/Super Admin bypass. Eli grant/revoke flow for this permission is audited; no contact-email auto-grant.
- Commercial policy values, legal return rules, real risk-coverage agreement and providers remain inactive until approved. Numeric test fixtures are labelled TEST_ONLY and rejected in production.
- Existing financial/product/review evidence is immutable. All amounts use bounded BigInt integer minor units and explicit currency; no floating-point money.
- Private bank/address/evidence data is neither public cache/index nor plaintext diagnostic logging. Network calls outside database locks; durable outbox and exact idempotency.
- Tracking submitted, carrier acceptance, delivery, eligibility, Eli approval and successful bank payout are distinct; timeout never proves success/delivery.

## Review Focus

- Concurrent refund/dispute/payout approval or callback must not pay the same obligation twice; Tasks2/4 own lock/conservation tests.
- A shipment of seller A must not release seller B's balance or reveal B's customer/order lines; Tasks1/2 own isolated-allocation tests.
- Forged/replayed/out-of-order carrier events and buyer silence must not become delivery by elapsed order age; Task1 owns evidence tests.
- Post-settlement return cannot be paid from nonexistent reserve or silently rewrite paid financial history; Tasks2/3/4 own coverage/recovery tests.
- Historical order/offer ownership changes and Admin/Super Admin permission bypass must not transfer proceeds/authority; Tasks1/3/4 own immutable-attribution/permission tests.

## File and Interface Map

- Create `src/modules/settlements/domain/{money,ledger,policy,eligibility,payout}.ts`, corresponding unit tests; application/service and infrastructure/{repository,local-payout,outbox,reconciliation}.ts.
- Create `src/modules/commerce/domain/{partner-order,shipment,returns,disputes}.ts` and infrastructure/{partner-orders,shipments,returns,disputes}.ts with focused tests.
- Modify existing checkout/pricing/eligibility/operations/privacy/payment boundary callers only at documented interfaces; do not replace existing subscription/photo-order models.
- Add ordered migrations for allocations/fulfillment/evidence, policy+balanced ledger/outbox, return/dispute/refund references; schema preserves old pointers/receipts.
- Add partner orders/settlements, buyer issues and Admin dispute/settlement route families. Tests in `tests/integration/protected-{orders,returns,ledger,payouts}.test.ts` and `tests/e2e/protected-commerce.spec.ts`.

## Task 1: Supplier allocation and evidence-based fulfillment

**Interfaces:** `confirmProtectedOrder(actor,command,policyRevisionId)` consumes A's approved supply snapshot; `acceptAllocation/rejectAllocation`, `submitTracking`, `recordVerifiedCarrierEvent`, `confirmReceipt` carry actor/version/requestKey. Carrier port returns normalized signed/verified event IDs, shipment identity and kind, not raw client state.

- [ ] Write RED tests for two suppliers under one financial receipt, exact line ownership, quantity conservation, existing stock locks, duplicate confirm, changed supply/price revision and old-endpoint bypass.
- [ ] Implement additive typed SellerAllocation/Line and Fulfillment/Line/Event linked to original order/item/approved partner revision. Quote includes per-allocation totals and deterministic remainder rules supplied by policy; incomplete policy fails closed.
- [ ] Write RED tests for seller acceptance timeout/reject after paid, accepted shipment once, tracking string without carrier acceptance, forged/replay/out-of-order carrier events, delivery evidence and silence without evidence. Implement explicit transitions and deadlines from order's immutable policy snapshot.
- [ ] Preserve existing lock order (owner/narrative/product/stock) and add allocation locks consistently; decrement/reservation conversion only once at verified dispatch transition. Split/partial shipment cannot exceed outstanding quantity or expose other seller lines.
- [ ] Real PG integration, unit/lint/types and legacy checkout regression green; commit. Operational carrier-review fallback is authenticated and audited, never pretending carrier integration exists.

## Task 2: Versioned protection policies and reconciled ledger

**Interfaces:** `ProtectionPolicyRevision` has DRAFT/APPROVED/ACTIVE, explicit commercial settings and TEST_ONLY scope; `postLedgerTransaction(sourceKey,entries)` atomically appends balanced entries; `allocationBalances`/`payoutEligibility` return derived held/disputed/reserve/available/inflight/paid values and blockers.

- [ ] RED property/table tests: currency mismatch, negative/overflow, unequal debit/credit, duplicate source key altered payload, rounding remainder, refund/payout greater than payable and different owners; no mutable direct balance writes.
- [ ] Implement ledger transaction/entries and SQL constraints/unique source keys with PG tests. Receivable, partner payable, platform share, reserves, refund and payout movement reconcile to verified parent payment; no ledger income from migration/backfill.
- [ ] Add policy repository and fixture helper only in tests. A policy cannot activate with missing fee/shipping/tax/discount allocation, return deadlines or risk source. Test fixture values are explicit assertions, never commercial defaults or production fallback.
- [ ] RED tests for warm reads after dispute/withdrawal, concurrent hold/release, order policy unchanged by later edits, qualification expiry, insufficient coverage and rank-only early payout rejection. Implement eligibility using qualified audited risk coverage, exact allocation and live account checks.
- [ ] Verify conservation/concurrent PG tests plus full units/lint/types; commit and publish the bounded balance DTO consumed by UI/C.

## Task 3: Item-level dispute, return and authorized refund

**Interfaces:** `openDispute/openReturn(actor,orderId,lines,reason,requestKey)`, `reviewReturn/decideDispute(actor,caseId,version,decision)`, `confirmReturnedReceipt`, `requestProtectedRefund`. Explicit Finance Admin assignment checked against active DB user inside each command; only Eli grants/revokes that role. An ordinary Admin's legacy refund command cannot service protected-policy orders.

- [ ] Write RED tests for buyer/partner IDOR, generic Admin/Super Admin denial without finance grant, pending shipment/inspection/post-payout complaints, partial quantity bounds and repeat/reopened disputes. Test allowed finance grant and revoked/deleted identity, not just hidden buttons.
- [ ] Implement case/evidence/line/event lifecycle with private evidence, deterministic amount holds, deadlines and reasoned decisions. Refund authorization and provider-success remain separate; payment/reference/amount come from immutable snapshots.
- [ ] Add RED concurrent tests: legacy full refund vs protected partial path, return vs payout approval, returned quantity > delivered, two refund attempts, post-payout insufficient coverage. Shared order/ledger locking caps cumulative refunds and avoids both models paying the same lines.
- [ ] Implement quarantine disposition for physically returned stock (no automatic resell), explicit risk/debt resolution for refunded-after-payout amounts and safe missing-policy/coverage state. Do not deny basic buyer claims merely because seller has been paid.
- [ ] Verify privacy/export/deletion boundaries, original RRR decisions (including review after delivered+refunded), full units/focused PG/lint/types; commit.

## Task 4: Eli approval, durable payout and reconciliation

**Interfaces:** `createPayoutCandidate`, `approvePayoutByEli`, `executePayout`, `reconcilePayout` with immutable partner bank-destination revision, amount/currency, qualification/coverage and policy. `PayoutProvider.request/verify/lookup` normalized external proof; local adapter explicitly TEST_ONLY and production forbidden.

- [ ] RED tests: Finance Admin/general Admin/Super Admin cannot approve seller payout; actual active Eli can; stale approval after dispute/changed destination/qualification fails; one beneficiary cannot read another payout.
- [ ] Implement persisted candidate/approval/attempt/provider-event/outbox records. Reserve exact funds in transaction, call provider outside lock, process event/source/reference/amount/currency idempotently with redacted logs. Never mark SUCCEEDED from an admin click.
- [ ] RED tests for callback forgery/replay/out-of-order, network timeout after provider success, retry same key/reference, two workers on same job, destination changed, refund competing with in-flight payout and ambiguous transfer status. Implement bounded worker with leases and RECONCILIATION_REQUIRED, not blind reissue.
- [ ] Protect refunds with in-flight payout amounts: freeze/reserve/reconcile before authorizing overlapping transfer; verified past payment is immutable, recoveries append entries. Test no-negative available funds unless approved explicit receivable liability path, never silently manufacture coverage.
- [ ] Real PG concurrent tests and full units/lint/types green; commit. External adapter stays unavailable; no credential collection or real bank call.

## Task 5: Real role-based interfaces and acceptance

**Files:** `/fa/account/partner/orders/[allocationId]`, `/fa/account/partner/settlements`, `/fa/account/orders/[id]/issues`, `/fa/admin/disputes/[id]`, `/fa/admin/settlements`; components/tests and Persian operations guide/report.

- [ ] RED action/component tests for server-side role/ownership, correct per-seller quantities/amounts, tracking awaiting proof, customer claim, Finance Admin decision and Eli-only payout controls; each has version conflict/empty/error/retry states.
- [ ] Implement interfaces consuming Tasks1–4, preserving each storefront identity and honest local-test financial labelling. Banking details/evidence visible only to explicit authorized audience; no raw account data in list rows.
- [ ] E2E isolated DB/output: two sellers, buyer pays simulation, accepts/rejects, partial dispatch, carrier proof, receipt, dispute/partial return, finance decision, Eli approval and normalized simulated payout. Run negative paths and delayed success; verify legacy receipts/reviews still work.
- [ ] Full unit/PG/restore/lint/types/production build/relevant E2E, preserve preview DB when applying additive migrations with exact target backup. Draft commercial settings do not get activated merely to make readiness green.
- [ ] One independent end-of-package review; Important fixes RED→GREEN/full suite. Record what B implements, remaining provider/legal/policy activation gates and no real payment claim. Update FUNDS checklist only with actual evidence; local commits only.

## Self-review and handoff

Tasks implement all money/order/dispute requirements in approved design without choosing commercial numbers. Each risk has an explicit test owner; A supply snapshots and roles are inputs, C performance attribution is an output. Historical subscription/photo models stay outside physical supplier settlement. Any newly discovered important business choice must be asked, not hidden in a fixture or migration. Execute after owner review with the previously selected continuous inline method.
