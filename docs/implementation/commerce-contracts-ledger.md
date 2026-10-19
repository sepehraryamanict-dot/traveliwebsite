# Native execution ledger — plan: docs/superpowers/plans/2026-10-14-commerce-contracts.md

Base9fb9939; narrative acceptance complete. Owner asks to proceed with next priorities and quantify remaining construction. Estimate75%±5 software construction,25% remaining; methodology and launch exclusions in release-1-progress.md.

Ruling: preserve continuous Native authorization instead of renewing routine design permission — original owner explicitly requests coding and asks only for missing non-configurable business facts — cost if wrong: written design/plan expose architectural choices for correction rather than pausing.
Ruling: implement a standalone domain foundation before inventory/cart persistence and checkout — existing Order/webhook are subscription-specific and financial boundaries must be explicit — cost if wrong: no shopper purchase UI is added by this small foundation; later vertical slices are still necessary.
Ruling: reuse current feature checkout and unchanged local preview; isolated tests for database-changing slices later — preserve known owner data/preview — cost if wrong: new unused modules share the checkout until acceptance; no schema or existing routes change here.
Ruling: estimate effort-weighted Release1 software rather than count routes/tasks — owner now explicitly requests a percentage — cost if wrong: weights are judgment with±5 percentage-point uncertainty; external launch readiness is excluded and reported separately.

Preflight: pricing consumes validated cart quantity and existing FinancialPolicy/money functions; policy shipping extension structurally preserves prior quote fields; inventory decisions and fulfillment are pure and cannot mutate real stock/payment. No impossible business fact found. Tasks1/2 pending.

Task1 GREEN10 focused contracts after initial missing-module RED. Inspection added a meaningful RED requiring malformed/oversized price input to produce ZodError rather than a raw BigInt SyntaxError; bounded canonical precheck fixes conversion before arithmetic. Typecheck0 on final code. No schema, provider, subscription or UI changes. Task1 ready to commit.

Task2 complete: final fresh all-unit160/45 files, lint0/typecheck0. Fresh read-only final reviewer no Critical/Important/Minor; it declined future persistence/concurrency/product approval/authorization/UI/production-policy/provider/launch claims, retained as later gates with costs in commerce-contracts.md. Source fingerprints and raw logs retained. No schema/routes/provider/subscription behavior changed; software estimate remains75%±5, not increased by helper counts. Owner preview remains on same existing data. Local feature branch retained without external integration.
