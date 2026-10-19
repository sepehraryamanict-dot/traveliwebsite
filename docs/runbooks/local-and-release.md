# Local execution and release operations

## Native demo and verification

Use Node 24, `npm ci`, `npm run db:generate`, then `npm run dev:local`. The Native demo creates an isolated UTF-8 PostgreSQL database, applies migrations and seeds, runs Next at http://127.0.0.1:3000 and stops PostgreSQL when the app exits. Test admin: `admin@example.test` / `Local-test-admin-password-123`. These are known test credentials; never expose the demo publicly. Prices, galleries and CMS content are fictional development examples. Data directories stay under ignored `.local/test-db` for investigation; each run starts fresh.

For persistent local data, copy `.env.example` to `.env`, generate AUTH_SECRET, configure seed admin credentials and run Docker Compose or supply a local PostgreSQL DATABASE_URL. Run `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Seeds refuse NODE_ENV=production.

`npm run verify:clean` snapshots source into a fresh system temporary directory outside the checkout and runs lockfile installation, Prisma generation, lint, typecheck (including Next type generation), unit tests, real PostgreSQL integration tests, the isolated restore drill, all browser tests and production build. It reuses neither node_modules nor .next. Summary: `.local/verification-result.json`; logs are in the snapshot. Windows uses installed Edge; Linux CI installs Chromium. Tests exercise local adapters in development; the production build disables local payments.

Browser specs are recursively discovered and partitioned into groups of4 files, with every file recorded once in the result's step arguments. Each group has its own disposable database and Next process; serial scenarios remain inside their file. Per-test limits and the600-second process cap remain unchanged. Playwright clears test-results between runs: preserve desired screenshots before the next batch starts and record their originating snapshot. The narrative acceptance evidence includes that origin record.

## Readiness and monitoring

`/api/health` is process liveness. `/api/ready` requires valid configuration, reachable schema and three development plan versions; it returns 503 without exposing configuration on failure. An unimplemented external payment adapter always leaves readiness unavailable. For launch, wire approved providers and replace development plan IDs in the probe with approved commercial configuration; never seed production just to satisfy readiness.

Readiness and API failures emit JSON timestamps, event codes and bounded request IDs. Credentials and personal fields are recursively redacted; API failures omit raw exceptions, request bodies and validation input. Proxies should propagate x-request-id and record response x-request-id. Restrict log access and configure retention. Alert on unavailable readiness, elevated 5xx/authentication failures and payment/entitlement discrepancies.

Targets: critical identity/order/entitlement availability 99.9%, public content 99.5%, API p95 ≤500ms excluding vendors, CWV p75 LCP ≤2.5s / INP ≤200ms / CLS ≤.1. These targets have not been measured under production load.

## Privacy and provider replacement

Consent purposes, timestamps and version are server-owned. Set CONSENT_POLICY_VERSION after legal approval; a new version requires fresh opt-in. Withdrawal appends immutable evidence. AnalyticsProvider receives server consent evidence; do not trust client consent flags at integration boundaries. Local email stores only template/reference in memory and sends nothing externally. Production email needs a durable idempotent outbox and delivery adapter.

The local API runs privacy jobs synchronously; a production queue can call `processDataRequest` with an internal persisted request ID. `npm run privacy:worker -- REQUEST_ID` processes a request; without an ID it expires downloads. Schedule expiry daily. RetentionPolicy export TTL is 1–30 days (development default seven). Exports exclude credentials/sessions. Deletion removes credentials and sessions, cancels access, pseudonymizes the retained user and erases previous exports while preserving financial foreign keys and immutable audit/consent evidence. Legal holds and approved financial/audit retention periods and archival deletion are launch inputs.

Implement PaymentProvider using authenticated raw vendor payloads and unique event IDs. Retain exact amount/currency/reference checks, atomic activation and concurrent replay tests. Wire an external factory, configure secrets and test in the vendor sandbox. Implement EmailProvider, private MediaProvider and consent-aware AnalyticsProvider behind infrastructure boundaries; domain code must not import vendor SDKs. AIProvider stays disabled.

## Backup, restore and rollback

Use encrypted managed PostgreSQL backups, continuous WAL/PITR, a backup role separate from the application and storage outside the app host. Targets: RPO ≤15 minutes, RTO ≤4 hours. For logical backups use `pg_dump --format=custom --file=traveli.backup` with credentials supplied through protected PGSERVICE configuration, not shell history. Alert on backup age/errors and test storage access controls.

Production logical restore drill: provision an isolated database, run `pg_restore --no-owner --dbname=RESTORE_DATABASE traveli.backup`, verify migration history, append-only triggers, order/payment totals, subscription/grant counts and published snapshots. Run authorized/unauthorized smoke checks on a private restored deployment. Record elapsed restore time and recoverable timestamp. Managed encrypted backup retrieval, logical restore, WAL/PITR and restored deployment smoke checks remain unverified here.

Local physical restore drill: `npm run test:restore` creates its own disposable Native PostgreSQL cluster, applies all seven migrations and development seeds, creates a paid VIP order and consent through application services, then disconnects and fully stops that cluster. It copies the stopped data directory to a backup, copies that backup into a separate restoration directory, starts only that restored copy on the allocated test port and checks every public table's row count and SHA-256 fingerprint, payment/access behavior, Persian content and product snapshots, catalog media, append-only audit/consent/product revisions and a financial foreign key. Both test clusters are stopped afterward; the running demo is untouched. Evidence and fixture-only unencrypted directories remain under ignored `.local/restore-drills/run-*`. Never use live data directory copying as a backup method. This cold physical method requires compatible PostgreSQL binaries/platform; it is not a production backup recommendation. Historical six-migration proof remains in `docs/implementation/restore-verification.md`; the catalog drill is recorded separately in `docs/implementation/catalog-verification.md`. The small-fixture timing does not establish production RPO/RTO.

Release: retain artifact and commit hash, validate HTTPS/secret/provider policy, back up before migrations, apply `prisma migrate deploy` once, deploy, then smoke-test. Do not run development seeds. Use additive compatible migrations. Roll application back to the last schema-compatible artifact. Never edit applied migration files; destructive changes require approved forward repair or isolated PITR recovery with reconciliation of newer transactions. Do not silently rewrite immutable evidence.

## Remaining external launch inputs

Approved prices/benefits/cadence and tax/refund/invoice policies; consent/privacy/retention wording; commercial plan provisioning and first-admin process; domain/TLS/hosting/database credentials; real payment/email/media/analytics choices and adapters; monitoring ownership; measured backup restore/load/CWV evidence. Development gates prove the local first-user slice, not external deployment readiness. Dependency audit evidence is recorded separately in the verification report.

## Catalog operations

Public routes: /fa/jeweli and /fa/travel-shop plus published slugs. Admin manager: /fa/admin/products; requires Admin or Super Admin on each page and action. Development fixtures are fictional and seeding is disabled in production. Real catalog assets need an implementation of CatalogMediaProvider; its local SVG allowlist is separate from protected gallery storage. Supply approved product copy, categories, brand/warranty evidence, currency and exact integer prices before replacing samples. Stock, physical orders, delivery, returns and tax/invoice policies belong to the separate sales slice.

For acceptance set TRAVELI_E2E_PORT=3001 and run npm run verify:clean. This installs a separate temporary snapshot and disposable databases; browser tests use the installed Next CLI --webpack because Turbopack HMR panicked on this Windows host. The production build remains mandatory. Keep the owner preview on port 3000 and never reset or migrate its cluster for acceptance. On 2026-10-13 the prior preview process was absent; a new dev:local disposable cluster was started, leaving old cluster files untouched. Preview data is developmental and not production persistence.

Production taxonomy bootstrap: after schema migrations and before first product creation, review docs/config/catalog-categories.example.json (or supply an approved strict JSON array of id/storefront/slug/name). With deployment-operator DATABASE_URL configured, run npm run catalog:categories -- docs/config/catalog-categories.example.json. This command is available in production, applies categories transactionally, preserves category identity, supports approved name updates, audits changes and is repeatable without creating products/media. Never run db:seed in production. The web manager and all product actions remain Admin-only. The media provider must declare storefront ownership only for keys it can actually serve; the manager omits unsupported gallery and cross-store choices.

The current preview was subsequently resumed against the same existing run-R1TdaW development cluster (port 55567), without initialization, migration or seeding. The app runs detached with next dev --webpack on port 3000; current output is in .local/preview-persistent.log and .local/preview-persistent-error.log. These are local development processes, not production hosting.

## Unified Admin entry

Open /fa/admin with an Admin or Super Admin account. It shows real aggregate content/product statistics and links to the CMS and both catalog managers. Publication counts follow the live snapshot pointer, so draft edits do not remove an existing publication from the count. The shared navigation is static; page/action authorization remains independent.

Clean verification defaults to browser port 3001; override with TRAVELI_E2E_PORT only when necessary. Playwright prepares three development routes before browser interaction assertions, with unchanged test/expect time limits. This avoids timing Webpack compilation as login/navigation behavior; production build and performance certification are separate checks. See docs/implementation/admin-dashboard.md for complete acceptance, recovery and source-match evidence.

## Narrative operations

Open `/fa/admin/narratives` with Admin/Super Admin. Create a Journey, review it through Internal/Media/SEO stages and publish. An Experience needs1–20 existing Journey references and at least one live parent at publication. Related selectors offer supported public products, gallery images, news and travel offers; unavailable saved references remain explicit choices rather than being silently dropped on edit. Covers are optional and require a public supported media key; the deterministic local provider is replaceable.

Edit saves a new draft while the last approved revision stays public. Workflow actions operate on saved fields. On a stale edit, the form retains typed text and selected relationships; open the offered second-tab version review before deciding how to reconcile. Archiving the last live parent immediately hides related Experiences from detail/list/search/sitemap; republishing that parent can restore their already-approved snapshots. Archiving one of several live parents does not hide the child. No public deletion API rewrites immutable history.

On2026-10-13 the exact existing owner cluster run-R1TdaW was cold-backed-up to `.local/backups/narrative-before-1791920042880`, then migration8 was applied and the client regenerated with preview stopped. All preexisting public-table counts/hashes match before/after. The same cluster/port was resumed without initialization or seeds. On2026-10-14 it was resumed again after processes were absent; restarting the preview is not an instruction to reseed, rerun migration or replace its data. Deployment, smoke and fingerprint evidence are recorded with the narrative implementation report.

## Inventory and cart operations

Open `/fa/admin/inventory` as Admin/Super Admin. Products start with no stock record and zero availability; enter an absolute on-hand count plus the reason for adjustment. Reserved/committed quantities remain visible to administrators and the count cannot fall below their sum. Every successful change creates an immutable actor/reason/delta audit event. Counts are not populated by seeding owner data.

An add control appears on a published catalog detail only when it has an approved positive price in the configured settlement currency, positive available stock and a product link from a published Experience with a live approved Journey parent. Create/publish these editorial relationships in `/fa/admin/narratives`; draft edits do not alter the approved public association. Catalog browsing remains available before sales eligibility. Production excludes development-only products.

The shopper's `/fa/cart` is private to their authenticated account and persists across sessions. Add commands accumulate quantity; updates/removals use an expected whole-cart version. Neither adding nor updating reserves stock. Unavailable saved items can be removed, and a shortage requires reducing quantity. The displayed sum is merchandise subtotal only; final fees/order/payment remain a separate implementation slice.

Dirty inventory/cart fields keep their captured version when the page refreshes after another form succeeds. A conflict preserves entered values and offers a second-tab review; explicitly reload/reconcile before resubmitting. Pristine fields can refresh to current data. Account export includes only the owner's cart and deletion clears cart/items under the user lock while preserving financial/audit records.

Owner migration9 was additive after a verified cold backup at `.local/backups/inventory-cart-before-1791960575227`. All preexisting public-table counts/hashes remained identical and the same run-R1TdaW database/ports resumed without seeds/reset. Acceptance runs exclusively in disposable clusters. Never reset/reseed owner data to reproduce cart or inventory tests. The local restore drill now includes Stock/Cart/CartItem rows and SQL bounds; it does not certify managed backups/PITR or production capacity.
