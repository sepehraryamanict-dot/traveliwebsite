# Order operations implementation plan
Spec: docs/superpowers/specs/2026-10-15-order-operations-design.md
Execution: Native inline, TDD, commit per task. Base086dc7e. Do not mutate owner data with test fixtures.

### Task 1: Guarded operational commands and refund port
Files commerce/domain/operations.ts, operations.test.ts; commerce/infrastructure/local-refund.ts and test. Strict version/reason, shipment and delivery evidence; full-refund policy before dispatch; signed idempotent deterministic local provider, production guard. Write missing-module RED, implement GREEN; all units/typecheck/lint; commit.

### Task 2: Durable operation/refund aggregate
Files prisma/schema.prisma, migration202610150001_order_operations, commerce/infrastructure/operations.ts, integration/order-operations.test.ts, privacy/service.ts, operations/restore.test.ts. Add versioned state, unique full refund and append-only event table, DB checks/FKs. Fresh actor/owner ordered locks and CAS, fresh role/ownership guards; atomic event/audit and inventory release only after verified refund. Provider calls outside transaction, replay-safe failure recovery. Native RED to GREEN including dispatch/refund races, immutable financial evidence, deleted-owner compensation and privacy export; all units/typecheck/lint and cold restore; commit.

### Task 3: Admin workflow and owned receipt progress
Files app/fa/admin/orders/{page.tsx,[id]/page.tsx,actions.ts}, components/commerce/operations-form.tsx, app/fa/account/orders/[id]/page.tsx, checkout/actions.ts, admin/layout.tsx; action/unit and e2e/order-operations.spec.ts. Guarded lists/detail, status timeline, bounded retained forms, request/review/signed local execution. Native owner data migrates only after cold backup/hash preservation and independent gates. Browser shipment and refund acceptance; commit.

### Task 4: Review and whole-slice acceptance
One fresh final reviewer as Native skill requires. Important fixes one RED/GREEN pass; minor findings ledgered. Fresh install/generate/lint/typecheck/all unit/native/restore/browser/build, source equality and mobile inspection; update reports/progress without claiming all15% complete prematurely; commit and retain local branch.

Review Focus: actor/owner lock ordering and role removal races; refund versus dispatch; retry after provider success/process failure; paid versus late-payment compensation; exact amount/reference and append-only events; no stock double release; no private shipping in lists/logs; production local refund disabled; owner deletion retains financial evidence.

Execution status: Tasks1–4 accepted locally. Final fresh whole gate passed13/13,196 units,57 native,restore1,browser41/18files,build0. One reviewer Important fixed RED→GREEN; one Minor deferred. Evidence and decisions: docs/implementation/order-operations.md and order-operations-ledger.md. Local branch retained as planned.
