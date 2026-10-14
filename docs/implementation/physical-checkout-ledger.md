# SDD ledger — plan: docs/superpowers/plans/2026-10-14-physical-checkout.md

Base c3810dd. Branch codex/physical-checkout; owner-selected Native inline in the existing checkout; independent installation for checks. Existing clean inventory/cart acceptance is not repeated as implementation work.

Ruling: Use continuous Native authorization without another design-approval loop — owner explicitly directed coding and only asks about missing unconfigurable business facts — cost if wrong: revise the written design/plan and reversible local commits.
Ruling: Reuse existing checkout on a new feature branch and independent test installation — preserves the owner preview and previously selected workflow — cost if wrong: unverified source can hot reload until final acceptance; financial entry points stay local-only.
Ruling: Split settlement from fulfillment/refund execution — each needs its own operational policy and verification — cost if wrong: REFUND_REQUIRED needs manual follow-up until the next financial slice, never launch as completed refunds.

Preflight: Task1 exports validators/digests/policy consumed by Task2/3; Task2 transaction helpers consumed by privacy and worker; Task3 consumes string-only private DTO. Existing subscription Order has mandatory planVersionId and is intentionally separate. No contradictory names or destructive migration required.

Task 1: complete — missing checkout module RED; strict shipping/command/digests/local policy GREEN3; all unit178/51files and tsc --noEmit exit0. No database or UI mutation yet.
