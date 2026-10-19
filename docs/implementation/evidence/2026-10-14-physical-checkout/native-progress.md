# SDD ledger — plan: docs/superpowers/plans/2026-10-14-physical-checkout.md

Base c3810dd. Branch codex/physical-checkout; owner-selected Native inline in the existing checkout; independent installation for checks. Existing clean inventory/cart acceptance is not repeated as implementation work.

Ruling: Use continuous Native authorization without another design-approval loop — owner explicitly directed coding and only asks about missing unconfigurable business facts — cost if wrong: revise the written design/plan and reversible local commits.
Ruling: Reuse existing checkout on a new feature branch and independent test installation — preserves the owner preview and previously selected workflow — cost if wrong: unverified source can hot reload until final acceptance; financial entry points stay local-only.
Ruling: Split settlement from fulfillment/refund execution — each needs its own operational policy and verification — cost if wrong: REFUND_REQUIRED needs manual follow-up until the next financial slice, never launch as completed refunds.

Preflight: Task1 exports validators/digests/policy consumed by Task2/3; Task2 transaction helpers consumed by privacy and worker; Task3 consumes string-only private DTO. Existing subscription Order has mandatory planVersionId and is intentionally separate. No contradictory names or destructive migration required.

Task 1: complete — missing checkout module RED; strict shipping/command/digests/local policy GREEN3; all unit178/51files and tsc --noEmit exit0. No database or UI mutation yet.

Task 2: complete — native missing module RED; real PG physical checkout5, cart5/privacy2 GREEN12, all178units, independent generate/typecheck/lint0. Cold physical restore GREEN1 with all-table fingerprints, ten migrations, paid physical receipt/items/event/committed stock and immutability. Owner database not yet migrated. Package worker command delegates to tested expiry service without provider calls.
Task 3: started — missing actions module RED for guest/forged-field/stale-address/private metadata tests; no UI implementation before Task2 native gate. Earlier task2 verification snapshot excludes these unfinished Task3 tests.

Task 3: complete — private checkout/history/receipt UI/actions, fresh ownership guards, approved quote digest, retained shipping values and full-document quote refresh; production retains historical receipts but disables local creation/simulation. Browser2 GREEN, native18 (physical11/cart5/privacy2), restore1, all183units/52files and generate/typecheck/lint0 in independent installation. Four actual Postgres40P01 deadlocks reproduced with a waiting checkout/delete/stock/cart operation and CMS actor FK insert; FOR NO KEY UPDATE on commerce/privacy owner locks preserves mutual exclusion while allowing FK KEY SHARE, all four GREEN. A stale pg_stat_activity transaction snapshot was a test-observation defect; moved observation to independent fresh statements before reproducing real deadlocks. No timeouts/checks weakened.

Owner deployment passed with a verified cold backup at .local/backups/physical-checkout-before-1792004434324, additive migration10 and root client generation; every preexisting table's count/hash preserved. Same R1TdaW/55567 database and3000 preview resumed, expiry worker attached to preview lifetime; no seed/reset or invented owner inventory/narratives. Local driver/proofs .local/physical-checkout-owner-*; final acceptance evidence capture pending.

Ruling: Use conservative sorted locks over current Journey then Experience rows before selected products/stock — published relationship withdrawals must not race checkout — cost if wrong: checkout throughput can be limited until an indexed relation-lock design is measured and adopted.
Task 3: complete (commits ef04370..f736c34, tests: node node_modules/vitest/vitest.mjs run →              at least ~9.61s faster with isolate: false — reuses workers across files instead of one per file)
Task 4: complete (commits 9d08ac2..812a4a8, tests: node .local/check-physical-checkout-evidence.mjs → PASS fresh clean gate, source equality, complete browser coverage, visual evidence and owner preview smoke)
