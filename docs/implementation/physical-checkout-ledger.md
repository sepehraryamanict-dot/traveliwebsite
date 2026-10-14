# SDD ledger — plan: docs/superpowers/plans/2026-10-14-physical-checkout.md

Base c3810dd. Branch codex/physical-checkout; owner-selected Native inline in the existing checkout; independent installation for checks. Existing clean inventory/cart acceptance is not repeated as implementation work.

Ruling: Use continuous Native authorization without another design-approval loop — owner explicitly directed coding and only asks about missing unconfigurable business facts — cost if wrong: revise the written design/plan and reversible local commits.
Ruling: Reuse existing checkout on a new feature branch and independent test installation — preserves the owner preview and previously selected workflow — cost if wrong: unverified source can hot reload until final acceptance; financial entry points stay local-only.
Ruling: Split settlement from fulfillment/refund execution — each needs its own operational policy and verification — cost if wrong: REFUND_REQUIRED needs manual follow-up until the next financial slice, never launch as completed refunds.

Preflight: Task1 exports validators/digests/policy consumed by Task2/3; Task2 transaction helpers consumed by privacy and worker; Task3 consumes string-only private DTO. Existing subscription Order has mandatory planVersionId and is intentionally separate. No contradictory names or destructive migration required.

Task 1: complete — missing checkout module RED; strict shipping/command/digests/local policy GREEN3; all unit178/51files and tsc --noEmit exit0. No database or UI mutation yet.

Task 2: complete — native missing module RED; real PG physical checkout5, cart5/privacy2 GREEN12, all178units, independent generate/typecheck/lint0. Cold physical restore GREEN1 with all-table fingerprints, ten migrations, paid physical receipt/items/event/committed stock and immutability. Owner database not yet migrated. Package worker command delegates to tested expiry service without provider calls.
Task 3: started — missing actions module RED for guest/forged-field/stale-address/private metadata tests; no UI implementation before Task2 native gate. Earlier task2 verification snapshot excludes these unfinished Task3 tests.
