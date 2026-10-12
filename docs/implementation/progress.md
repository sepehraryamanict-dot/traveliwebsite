# Execution ledger — docs/2026-10-05-traveli-first-user.md

Ruling: Input documents and saved plan are located directly under docs; use those exact supplied files. Cost if wrong: replace source references.
Ruling: Dedicated empty traveli-web directory initialized on implement/first-user; Native execution proceeds here as requested.
Ruling: Build Brief overrides historical freeze/readiness restrictions and pending DEC-P0-016–022 language. Implement fixed Release 1 choices.
Pre-flight: Identity user IDs feed Membership, Orders and Privacy; database transactions and foreign keys remain authoritative.
Pre-flight: Content publication feeds SEO/public queries; only published snapshots are public, never working drafts.
Pre-flight: Payment callbacks feed entitlements; idempotency and atomic activation are required.
Task 1: in progress.
Task 1 RED: 5 assertions failed against empty implementations; GREEN: 5/5 passed.
Task 1 build: Next.js 16.3.8 production build passed. Next.js 15+ permits this version; upgraded from 15 to remove vulnerable runtime PostCSS.
Task 1 Ruling: ESLint 10 is incompatible with installed React lint plugin (context.getFilename API removed); pin compatible ESLint 9.39.5. Cost if wrong: update lint toolchain.
Dependency risk: npm audit reports 5 high findings in the dev-only ESLint fast-glob/micromatch/braces chain. Runtime PostCSS findings resolved; no forced downgrade of Next lint configuration.
Environment: Node 24.19.0 and npm 11.17.0 available; docker command unavailable.
Task 2: in progress; authorization RED 4/4 failed, GREEN 4/4 passed.
Task 2 Ruling: Run real PostgreSQL through embedded-postgres for integration verification because Docker is unavailable; retain Docker Compose for normal local development. Cost if wrong: replace the test harness, domain persistence remains PostgreSQL/Prisma.
Task 2 environment finding: Windows initdb defaults to WIN1252 and rejects Persian text; test cluster explicitly uses UTF8 and locale C.
Task 2 RED: direct audit update succeeded, proving database append-only protection was missing. Added a trigger rejecting UPDATE and DELETE.
Task 1: complete — lint (0 warnings), typecheck, 5/5 tests and production build passed. Database startup remains unverified because Docker is unavailable.
Task 2: complete — 9/9 unit tests, 2/2 PostgreSQL integration tests, lint, typecheck and build passed. Two migrations applied to a fresh UTF-8 cluster. Seed execution not yet verified.
Task 2 additional gate: seed ran on the fresh PostgreSQL cluster; admin role and audit evidence verified by integration test.
Task 4: in progress. Workflow authorization and preview RED→GREEN; stale revision integration RED→GREEN; browser admin publication passed.
Task 4 Ruling: Preserve published snapshots while editing a new draft so an unreviewed revision never replaces public content. Cost if wrong: change publication policy and migrate snapshot storage.
Task 3: complete — SEO RED 3/3; unit suite GREEN 12/12, locale browser test passed in installed Edge, lint/typecheck/build passed. Chromium CDN rejects downloads by location; installed Edge is the native fallback.
Task 4: complete — 16 unit tests, 5 PostgreSQL integration tests and admin publication browser test passed; lint, typecheck and build passed. Media selection test RED→GREEN.
Task 5: complete — 21 unit tests, 6 PostgreSQL integration tests and gallery access browser test passed; lint/typecheck/build passed. Forged tier query parameters do not grant data or media access. Seed pricing/cadence/benefits are explicitly non-production configuration.
Task 6: in progress — integer-money RED 7/7, authentic-callback RED, signature and origin GREEN, local upgrade browser passed.
Task 6 Ruling: Local payment simulation is limited to the owner of an order and disabled in production; real provider integration must implement PaymentProvider. Cost if wrong: replace local integration boundary; stored order/payment state remains provider-neutral.
Task 6 Ruling: Development financial policy uses configured tax basis points with floor rounding, manual refund review and local receipts; production tax/refund/invoice policy remains an external launch input. Cost if wrong: replace policy and version new quotes.
Task 6 RED: Concurrent order retry hit the database unique constraint; catch only verified P2002 and return the already committed matching order.
Task 6: complete — 32 unit tests, 8 PostgreSQL integration tests and local upgrade browser test passed; lint/typecheck/build passed. Concurrent order requests and callbacks create one paid subscription and one set of grants; failed payment grants nothing.
Task 7: complete — 34 unit tests, 8 PostgreSQL integration tests and public publication browser test passed; lint/typecheck/build passed. Persian news/offers and landing cards use published CMS snapshots; sitemap is dynamic. Public SSR uses explicit no-store policy plus publication revalidation; per-request React cache avoids duplicate reads.
Task 8: complete — privacy policy RED 2/2, integration RED 2/2, append-only evidence RED→GREEN; 36 unit tests, 2 focused PostgreSQL privacy tests and privacy browser test passed; lint/typecheck/build passed. Exports expire; deletion removes credentials/sessions and pseudonymizes the retained user, preserving orders and immutable audit/consent evidence.
Task 8 Ruling: Export TTL defaults to seven days in development; financial/audit history stays pseudonymous pending approved legal retention policy. Cost if wrong: replace retention configuration and archival policy before external launch.
Task 8 environment finding: Native on-demand route compilation exceeded Playwright's default five-second assertion deadline; use bounded 15-second assertions and 60-second journeys, without fixed sleeps.
Task 9: in progress — readiness/log redaction RED 3/3, local provider RED→GREEN, 40 unit tests and first-user browser proof passed before the tool outage; complete clean verification is now running.
Task 9 Ruling: Use next typegen before standalone typecheck and ignore framework-managed next-env.d.ts as the installed Next guide requires. Cost if wrong: adjust type-generation commands.
Task 9 Ruling: Production readiness fails closed until a real payment adapter and approved commercial plan provisioning are wired; the local first-user journey uses deterministic development adapters. Cost if wrong: update deployment probe and adapter selection.
Source update: Newly supplied supporting documents were extracted and relevant operations/Release 1 sections read. Their historical Pending Decision Guardrail still conflicts with the Build Brief; the baseline continues to resolve DEC-P0-016–022. Dossier confirms reservation/auction/supplier settlement/advanced AI are post-Release 1.
Task 9 CI compatibility: Allow the locked Linux x64 PostgreSQL package hydration script as well as Windows; the Linux workflow needs its native binary symlinks. Windows clean verification cannot certify the remote Linux job.
Task 9 clean RED: Fresh snapshot installed successfully and passed lint/typecheck/unit tests; integration setup exceeded the 30-second seed process deadline before test discovery. Increase the bounded cold-start deadline to 120 seconds; do not skip migration/seed evidence.
Final review: fresh-context gpt-6-astra reviewer, read-only. No Critical findings. Important: anonymous plan selection lacks login redirect; webhook activation does not share deletion's user lock. Re-grade draft-snapshot withdrawal from Minor to Important because removing a live article must not require publishing an unreviewed revision. One TDD fix pass covers all three.
Final: fixed guest upgrade — guest-upgrade browser test RED→GREEN.
Final: fixed callback/deletion serialization — real PostgreSQL interleaving RED (callback incorrectly committed)→GREEN; existing payment replay tests remain green.
Final: fixed withdrawal of edited published snapshot — stale/archive assertions RED→GREEN, CMS integration green.
Final: Ruling: Real providers/commercial/legal policies remain deferred inputs — explicitly allowed by baseline — cost if wrong: implement approved adapters/configuration before external launch.
Final: Ruling: Deployment/restore/load/CWV measurements remain unverified — local acceptance cannot certify operational SLOs — cost if wrong: run drills and performance measurements before launch.
Final: Ruling: Final acceptance is the clean execution gate, not the review verdict — reviewer was read-only — cost if wrong: withhold milestone until all commands pass.
Final: Ruling: Dependency risk is disclosed separately rather than applying incompatible forced downgrades — eight high audit findings, three retained in omit-dev Prisma CLI/config graph — cost if wrong: remediate and verify packaging before launch.
Final: Ruling: Artwork fidelity remains unmeasured — no rendered document comparison was performed — cost if wrong: run a focused visual fidelity pass.
Final: Ruling: Race severity concerns cancellation state, with protected access still denied to deleted users — fix shared serialization — cost if wrong: expand concurrent remote-delivery verification.
Task 9 isolation finding: Nested snapshots made Turbopack infer the parent checkout as workspace root. Move verification snapshots to the system temporary directory outside the checkout to prevent parent-workspace fallback.
Task 9: complete — clean system-temporary snapshot installed from lockfile; six migrations and real seeds applied; lint/typecheck, 40/40 unit tests, 11/11 PostgreSQL tests, 8/8 Edge browser tests and production build all exited 0. Durable evidence: docs/implementation/evidence/2026-10-12; source hash and limitations in verification.md.
Final fixes: all three reproduced findings are green, and the complete clean suite is green after the one fix pass. No deferred reviewer minors. Keep implement/first-user locally; no remote is configured and no push/merge/deployment was requested.
UX refinement 2026-10-12: owner approved the bounded onboarding/navigation/plans/gallery proposal and specified white, #5EE6ED, #F579D8, #FBC448. Shared tokens, reusable auth card, mobile disclosure, visibility/pending/error states, Persian benefit labels and locked-card guidance implemented. Focused tests RED→GREEN; font size and password-action spacing also reproduced and corrected. English document navigation fixes cold cross-locale duplicate robots; a single-line justified lint exception is recorded.
UX refinement verification: independent fresh install, lint/typecheck, 40/40 unit, 11/11 PostgreSQL, 12/12 browser and production build all passed. A non-assertion startup timeout was retained and resumed after executable-source byte equality checks. Evidence: docs/implementation/evidence/2026-10-12-ux. Preview remains active on 3000; regression used isolated port 3001. No backend authorization/payment/privacy rules changed.
