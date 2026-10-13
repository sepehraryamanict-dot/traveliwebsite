# Unified admin dashboard — 2026-10-13

Intent: resume the management dashboard proposed before catalog implementation. The owner chose catalog first; that catalog is complete. Continue with the existing management flow, a bounded addition at `/fa/admin`.

Scope: Admin/Super Admin authorization through the existing guard; anonymous login redirect; controlled member denial before queries; private dynamic metadata; Persian content and per-store product totals and publication counts; shared static management navigation; responsive white/turquoise/pink/yellow design; shortcuts to existing managers and public catalogs.

Publication counts use the same live pointers as public repositories, independently of current draft state. Sample records count and are explicitly explained. No personal, payment or invented inventory statistics. Six count queries return aggregates only. No schema, seed or provider changes.

Execution: Native inline, one bounded task; test first, focused gate then full independent verification, commit. Baseline `47663b9`. Existing feature checkout retained to preserve the active owner preview; no main/master implementation.

RED: dashboard test failed because `/fa/admin/page.tsx` did not exist. GREEN: 5 focused tests pass (anonymous, member, publication pointers/rendered values, empty data/private metadata, database failure propagation). Browser acceptance covers login redirect, admin navigation, private metadata, mobile overflow and screenshots.

Ruling: keep role checks in server pages/actions, not the shared layout — layouts do not serialize or replace leaf/action authorization. The new layout contains only static links. Existing CMS/product authorization remains in place; cost if wrong: navigation visibility may be mistaken for access, so tests check the dashboard guard before database queries.

Focused acceptance: lint, typecheck and 81 unit tests pass. Both live Edge dashboard browser tests pass; desktop and 390px mobile screenshots visually inspected, no horizontal overflow. The previous local preview had stopped between sessions; restarted the existing `run-R1TdaW` database (port 55567) and Next Webpack preview (3000), without initdb, migration or reseeding.

Independent review: fresh-context reviewer `dashboard_review`, gpt-6-astra, found no Critical/Important/Minor findings. Full runtime verification remains the implementer's responsibility. Review rulings: unchanged legacy CMS guest handling is outside this bounded change; existing publication transactions and SQL constraints maintain complete publication pointers, so corrupt unsupported records do not redefine counters; screenshot and runtime review completed by implementer rather than read-only reviewer. Cost if wrong: legacy CMS can still show its pre-existing generic guest error; future external DB writes must obey existing publication constraints.

Full clean verification: pending. Frozen source `traveli-web-clean-sR65GW` passed clean npm ci, Prisma generation, lint, typecheck, 81 unit tests, 27 real-Postgres integration tests and restore drill. First browser invocation safely rejected occupied preview port 3000 (no browser assertions ran). Continue browser suite and production build on the identical frozen source with `TRAVELI_E2E_PORT=3001`; keep original failed invocation evidence and recovery together.
