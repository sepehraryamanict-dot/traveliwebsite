# Inventory and cart implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL superpowers:executing-plans; owner-selected Native inline/TDD and commit after each tested task, one fresh final reviewer.

**Goal:** Add real managed stock and owner-scoped persisted cart to both catalogs.
**Architecture:** Additive Stock/Cart/CartItem schema, server eligibility from approved Product/Narrative snapshots, user/product stock locking, optimistic versions and independently guarded actions. No checkout/payment or stock reservation in a cart.
**Tech Stack:** Installed Next16/React19/Prisma6/PostgreSQL/Zod4/Vitest5/Playwright1; no added dependencies.
**Spec:** docs/superpowers/specs/2026-10-14-inventory-cart-design.md

## Global Constraints
- fa/approved white/turquoise/pink/yellow; public browsing preserved; empty stock default unavailable, no seeds.
- Stock counters0–1e9/version>=1/allocated<=onHand; Cart20 lines/qty1–99; virtual missing version0.
- Actor/server-owned pricing/approved revisions, complete live Experience+Journey linkage; no client userId/cartId/price/role authority.
- Short transactions user→product→stock; add additive, update/remove optimistic; cart never reserves stock.
- No database reset; backup/deploy before UI wiring; exact monetary strings and meaningful subtotal-only copy.

## Review Focus
- Concurrent first stock creation/cart adds preserve one stock row/all intended items (Task1).
- Forged role/user/cart/product state/price cannot cross ownership or publication eligibility (Tasks1/2/4).
- Parent/Product withdrawal or stock shortage rejects stale mutations and leaves removable saved items (Tasks1/4/6).
- Stale edits keep qty/reason and never silently retry/overwrite (Tasks1/2/4/6).
- Deleted-user export/cart commands cannot retain/expose a cart after account deletion (Tasks2/6).

### Task1: Schema, repository and eligibility
Files prisma/schema.prisma, migrations/202610140001_inventory_cart/migration.sql; modules/commerce/infrastructure/{repository,eligibility}.ts; domain/stock.ts; narrative/infrastructure/published.ts; tests/integration/inventory-cart.test.ts.
Interfaces PrismaCommerceRepository.adjustStock(actorId,productId,expectedVersion,onHand,reason), add(userId,productId,quantity), change(userId,productId,expectedVersion,quantity|null), read(userId), listStock(); availability(client,productId) approved server DTO; readPublishedNarrativesUncached(kind?,client?).
- [x] Missing repository RED; real PG constraints/audit/first-create/version races/concurrent additive commands and owner isolation GREEN4, including draft preservation/parent withdrawal/deleted actors.
- [x] Additive schema/indexes/SQL checks and guarded repository; independent generate/typecheck0, final native4 and lint0 verified; Task1 committed.

### Task2: Application/guards and privacy
Files commerce/application/{service,form-state}.ts/tests; privacy/service.ts, integration/privacy.test.ts.
Interfaces CommerceService authorized adjust/add/change/read; controlled retained form state; no actor/userId from raw form. Privacy export includes own cart, deletion clears under user lock.
- [x] Auth/forms missing RED; prototype-named form field RED and own-cart export missing RED observed before fixes. Retention and raw-error suppression verified.
- [x] Service/form/privacy GREEN7 focused units; all167 units, native6, typecheck0/lint0 in independent installation; Task2 committed.

### Task3: Preserved owner schema deployment
Files implementation/inventory-cart-ledger.md/evidence; machine-specific ignored backup/fingerprint runner.
- [x] Existing preview had no listener; resumed exact old database, verified data_directory, cold backup, additive migrate/generate and resumed same preview/port without seeds.
- [x] All preexisting table hashes/counts unchanged; preserved=true/passed=true/steps0 recorded before UI wiring; Task3 committed.

### Task4: Inventory manager and shopper cart
Files app/fa/admin/inventory/{page,actions}.tsx/ts, app/fa/cart/{page,actions}.tsx/ts; components/commerce/{stock-form,cart-forms,purchase-control}.tsx; products/product-detail.tsx; public-navigation.tsx/admin/layout.tsx; seo/route-policy.ts; action/guard/render tests.
- [x] RED independent auth before reads/actions, typed qty/reason retention, empty/private cart noindex, approved subtotal/unavailable removals and real product controls. Cart route policy noindex RED observed and corrected.
- [x] Responsive RTL forms/pages/current versions; both catalogs/admin/shared navigation connected. Eight focused units, all175 units/native6/generate/typecheck/lint0 in independent installation; final test-only action mocks included in repeated gate.

### Task5: Native/browser/restore acceptance
Files tests/e2e/inventory-cart.spec.ts, operations/restore.test.ts; focused tests for observed defects.
- [x] Real Admin stock fixture + published Journey/Experience product links, cart across sign-in/refresh, qty/remove/conflict/cross-user/privacy and stock/parent withdrawal; guest/member controls/mobile keyboard/screenshots. Four inventory/cart cases passed in clean browser batch2, including dirty cart/stock fields across sibling saves.
- [x] Cold restore migration9 plus Stock/CartItem/Cart contents/bounds GREEN1; actual Product withdrawal/shortage native case included in all41 passing integration cases. Original restore/browser/review RED failures recorded; final typecheck/lint175 units0 before task commit.

### Task6: Final review and clean gate
Files implementation/inventory-cart.md/ledger/evidence, coverage/runbooks/progress if warranted.
- [x] One fresh final whole-slice review, resumed same reviewer after one usage-limit interruption. One Important version-retention finding RED→GREEN in one fix pass; no additional blockers or deferred minors; future checkout guarantees explicitly out of this slice.
- [x] Clean ci/generate/lint/typecheck0, all175 units/41 native/restore1/browser37 across16 files in batches12/7/9/9/build0. All292 non-document source inputs match; screenshots inspected and owner HTTP smoke passed without reset.
- [x] Remaining order/payment/photo/account/external gates recorded; coverage/runbook and effort estimate80%±5 updated. Keep local branch; no whole-Release1 or external launch completion claim.
