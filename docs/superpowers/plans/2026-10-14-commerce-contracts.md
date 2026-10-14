# Limited commerce contracts implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL superpowers:executing-plans; continue owner-selected Native inline execution, TDD and a commit after each completed task.

**Goal:** Establish exact, safe contracts consumed by upcoming inventory/cart/order slices.
**Architecture:** Pure modules reuse existing bigint money guards and FinancialPolicy; no persistence or UI is wired yet. Future physical sales preserve current subscriptions and share verified financial infrastructure explicitly.
**Tech Stack:** Installed TypeScript6/Zod4/Vitest5/Next16; no dependency changes.
**Spec:** docs/superpowers/specs/2026-10-14-commerce-contracts-design.md

## Global Constraints
- Cart0–20 unique product IDs<=120, integer quantities1–99; quote1–20 unique approved lines.
- Positive canonical decimal prices<=9223372036854775807; single configured uppercase three-letter currency; bigint arithmetic/string snapshots, no client financial truth.
- Development policy only; real tax/refund/invoice/delivery remain approved configuration. No schema, seed, provider, navigation or current subscription behavior changes.
- RESERVED/COMMITTED/RELEASED decisions never reclaim freed stock on late payment; operational fulfillment never creates paid state.
- Existing owner branch/preview preserved; final foundation is not a live purchase flow.

## Review Focus
- Totals above JS safe integer remain exact and overflow fails closed (Task1 pricing).
- Client-injected prices/roles and duplicate/oversized/fractional cart items are rejected (Task1 cart).
- A malformed policy cannot return mismatching subtotal, negative/overflow fees or inconsistent final total (Task1 pricing).
- Success exactly at/after expiry or after release never consumes the final stock unit again (Task1 inventory).
- User-controlled state cannot create PAID or skip/downgrade fulfillment stages (Task1 fulfillment; future services must independently guard actors).

### Task1: Tested domain contracts
Files: src/modules/commerce/domain/cart.ts, pricing.ts, inventory.ts, fulfillment.ts, contract.test.ts.
Interfaces:
- parseCartItems(input:unknown): {productId:string,quantity:number}[]; rejects unknown fields/duplicates, allows empty stored cart.
- CommerceFinancialPolicy extends FinancialPolicy with settlementCurrency:string and quote(subtotal:bigint) returning subtotalMinor/taxMinor/shippingMinor/amountMinor bigint.
- DevelopmentCommercePolicy(settlementCurrency='IRR',taxBasisPoints=0n,shippingMinor=0n) local fixture adapter.
- quoteCart(input:unknown,policy:CommerceFinancialPolicy): JSON-safe {lines:[{productId,publishedRevisionId,title,sku,quantity,currency,unitPriceMinor,lineTotalMinor}],currency,policyVersion,subtotalMinor,taxMinor,shippingMinor,amountMinor}.
- reservationDecision(state:'RESERVED'|'COMMITTED'|'RELEASED',expiresAt:Date,now:Date,outcome:'success'|'failed'|'expired'):'COMMIT'|'RELEASE'|'REFUND_REQUIRED'|'NOOP'.
- fulfillmentTransition(current:string,next:string): allowed operational next state or INVALID_TRANSITION.
- [x] Focused missing-contract RED; added explicit malformed-price ZodError regression RED, then minimal implementation.
- [x] GREEN10 focused contracts and final typecheck0; evidence recorded; Task1 committed.

### Task2: Final foundation verification/report
Files: docs/implementation/commerce-contracts-ledger.md, commerce-contracts.md, release-1-progress.md; focused tests if review finds an actual defect.
- [ ] One fresh final read-only reviewer of this foundation and dependency interfaces; regrade findings, one necessary TDD fix pass; record declined judgments/costs.
- [ ] Run lint/typecheck/all units after any required changes; inspect exit codes/counts before claims.
- [ ] Record source scope, evidence, remaining physical/photo/UI/persistence/launch inputs and estimation method; commit Task2. Keep current local branch without push/merge/publish.

Next standalone slice: write inventory/eligibility + persisted cart design/plan, then implement its database, Admin controls and shopper UI with real-PG/browser gates. Order/payment/refund/delivery follow with explicit subscription regressions. Do not label these completed by this contract plan.
