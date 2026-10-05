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
