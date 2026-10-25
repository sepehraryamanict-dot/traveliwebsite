# Stabilization, Local Staging and Public Read Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Preserve the local baseline, run an independent persistent HTTPS staging instance, and bound public catalog/search reads without changing business policy or visual identity.

**Architecture:** Retain the modular monolith, PostgreSQL and current Next.js cache configuration. Implement explicit public read repositories and scoped cache invalidation; do not activate global Cache Components or add external search/Redis services.

**Tech Stack:** Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Prisma 6.19.3, PostgreSQL 18.4 for native local staging, Node.js scripts and existing Vitest/Playwright tools.

**Spec:** `docs/superpowers/specs/2026-10-24-stabilization-staging-performance-design.md` (owner-approved scope v1.0.0).

## Global Constraints

- Preserve the current preview DB and uncommitted four-page/storefront changes; no automatic seed, reset, push, merge, production payment or public launch.
- Keep marketplace, seller settlement and visual redesign undecided and unchanged. Eli-only editorial approval remains unchanged.
- Staging binds to loopback only, uses an independent persistent DB and output directory, HTTPS without automatically installing a trusted root, and external-payment readiness remains intentionally 503.
- Public catalog page size 24; filter and rating sort before pagination; exact published-snapshot semantics and private-data exclusion.
- Cache only public menu/taxonomy initially, TTL 60 seconds with mutation invalidation; do not cache sessions, stock, transaction prices, cart, authorization, admin or review eligibility.
- Verify against installed Next.js documentation, use apply_patch for source edits, test-first for changed behavior, record Persian evidence and limitations.

## Review Focus

- Draft category/slug or unpublished gallery access replacing published data must never enter catalog/search; integration publication-transition test owns this.
- Equal rating averages, unrated items and minimum-rating filters must paginate in the same order as the existing rational comparator; catalog parity fixture owns this.
- Staging PID reuse, occupied ports and mistaken DB targets must fail closed without killing an unrelated process or touching preview data; staging guard tests own this.
- Invalidation failure after publication and warm caches must not expose revoked content; cache scope/invalidation integration tests own this.
- Search substring, literal `%`/`_`/backslash, Persian normalization, tied ordering and last-page totals must match current behavior; search parity tests own this.

---

### Task 1: Preserve and verify the local baseline

**Files:** Existing modified/untracked product/editorial/navigation sources; create `docs/implementation/2026-10-24-stabilization-staging-performance.fa.md`; evidence under ignored `.local/`.

**Interfaces:** Consumes current worktree and preservation manifest; produces baseline SHA and recorded test results, without changing behavior.

- [x] Inspect worktree isolation, Git status, installed stack, current DB identity and existing CI/runbooks.
- [x] Run `npm test`, `npm run lint`, `npm run typecheck`; record 466/466 unit results and generated-type failure/recovery honestly.
- [x] Run `npm run test:integration` and `npm run test:restore` with native test PostgreSQL in fresh clusters, never preview URL. Expected: all tests pass or individually reported blockers.
- [x] Enumerate versionable files and inspect for secrets/private artifacts; stage only reviewed existing source/docs/migrations, not ignored runtime files. Commit a local baseline, record SHA; no remote operation.
- [x] Record file identity/path failures from orchestration separately from product-test failures; rerun from explicit absolute repo path.

### Task 2: Independent persistent local HTTPS staging

**Files:** Create `scripts/staging.mjs`, `scripts/staging-config.mjs`, `src/modules/operations/staging-config.test.ts`, `docs/runbooks/local-staging.fa.md`; modify `next.config.ts`, `package.json`, `.gitignore` only as needed for isolated output/scripts. Runtime artifacts under `.local/staging/`.

**Interfaces:** `resolveStagingConfig(root, env)` returns validated loopback ports, owned paths and binary locations; `assertOwnedStagingState(config,state)` rejects mismatched paths/identity. CLI commands `init`, `build`, `start`, `status`, `stop`, `restart`, `backup` and `restore-check`; no automatic system-start registration.

- [x] Write guard tests before code: own data path is below staging root; current preview path/port rejected; invalid marker or occupied non-owned port does not kill/overwrite; production env uses HTTPS and external payment; secret values omitted from status. Run focused test and see failures.
- [x] Implement config, isolated build selection in Next config and guarded lifecycle. Existing default dev output remains unchanged. Use existing native PG tools; generate fresh local secrets. Init/seed explicit and target-validated. Detect OpenSSL/available certificate tooling rather than assuming it exists; never trust a root automatically.
- [x] Add TLS loopback proxy, separate stdout/stderr and process ownership state. Public HTTPS origin must agree with auth/cookie configuration. Start/stop target the owned stage instance only. Ensure child processes survive launch appropriately in this environment.
- [x] Run focused tests green; initialize independent DB, apply migrations, optionally seed synthetic fixture only explicitly. Build/start production staging, verify `/api/health` 200, public page 200, `/api/ready` 503 while external provider is unwired. Restart and verify staging data plus owner-preview hashes unchanged. Test backup restoration in a separate scratch DB, never overwrite preview or staging in-place.
- [x] Run `npm test`, lint/typecheck; commit task and document commands, trust warning, SHA and status. A failed prerequisite is a recorded partial delivery, not a production-ready assertion.

### Task 3: Database-side catalog filtering and pagination

**Files:** Create `src/modules/products/infrastructure/catalog-page.ts`, `src/modules/products/domain/pagination.ts` and tests; modify catalog/souvenir listing components and validators, ratings read repository as needed; integration `tests/integration/catalog-pagination.test.ts`; add indexed read projection migration only if source JSON queries cannot meet the contract without it.

**Interfaces:** `readCatalogPage(storefront,input)` returns `{items,total,page,pageCount,ratingStatus}`; page validation returns valid/invalid explicitly. Existing detail/publication helpers keep their external contracts. Category and geography predicates use published data.

- [x] Read all callers, taxonomy/souvenir filters and rating policy. Write tests with >48 products, category descendants, draft/published differences, minimum score and tied/empty ratings, invalid/repeated/out-of-range page. Assert exact ordered IDs and totals against the existing pure rating selector. RED first.
- [x] Implement bounded SQL/Prisma reads with parameterized predicates, all filtering and rating order before LIMIT/OFFSET, deterministic ties. Preserve ratings unavailable behavior explicitly; do not silently pretend filters worked. Add valid page links preserving filters, and reset page when filters change. No storefront redesign.
- [x] Run parity integration tests on a fresh real PG cluster; inspect EXPLAIN and returned row counts at multiple fixture sizes. Migrate remaining listing callers deliberately; sitemap/batch processing must not be accidentally truncated.
- [x] Full suite, focused integration, lint/typecheck; commit and ledger actual measurements, no inferred production capacity.

### Task 4: PostgreSQL public search without loading the whole corpus

**Files:** Modify `src/modules/search/search.ts`, `local-provider.ts`, public search page and infrastructure; create `src/modules/search/infrastructure/postgres-search.ts`, `tests/integration/public-search-parity.test.ts`; schema/projection migration and publication repositories across content/products/narrative/destinations/gallery only if needed for a normalized public search projection.

**Interfaces:** Retain current query/result contract; public search backend executes bounded search/count and returns the same ordered `SearchResult`, normalized text/excerpts and error state. Projection maintenance, if used, shares source publication transactions and has idempotent backfill/reconcile commands.

- [x] Read current provider and all public-source rules. Capture parity fixtures: AND substring matching, scoring, newest ordering, kind/ID ties, Persian letters/diacritics/halfspace, literal SQL wildcard characters, public versus VIP/private and publish/unpublish. RED tests for bounded repository path and unchanged results.
- [x] Implement parameterized normalized PostgreSQL query and indexes; if projection is used, sync publication transitions atomically and backfill in bounded batches, not per-request whole-corpus rebuilds. Recheck current access grants at lookup where appropriate.
- [x] Compare exact IDs/order/totals/excerpts to the old implementation on identical fixtures. Test revocation, rollback and repeated backfill. EXPLAIN and record cold/warm read measurements with fixture sizes.
- [x] Full tests and targeted PG integration, commit. Do not add an external engine or quietly alter public ranking policy.

### Task 5: Scoped public cache, release evidence and whole-branch review

**Files:** Create `src/modules/operations/public-read-cache.ts` and tests; modify published menu/taxonomy readers and their publication invalidation boundaries; update Persian report/runbook. Use installed Next.js caching guide compatible with current config.

**Interfaces:** Small cache adapter with explicit storefront/locale keys, 60-second TTL, named public tags and mutation invalidation; no request cookies/session inside cache scope. Callers outside Next runtime can use an injectable uncached/test adapter.

- [x] Write tests for cold/warm repeated reads, distinct locale/storefront, publication invalidation and rejected private-data use; watch missing behavior fail. Include failure path and unchanged access rules.
- [x] Implement only menu/taxonomy cache; retain dynamic routes, live ratings and sensitive reads. Add exact invalidation after category/menu/content publication mutations, not only broad optimistic claims.
- [x] Run unit, integration, restore, lint/typecheck, independent production build and relevant E2E checks where available. Reverify preview and staging identity/data. Review no private files enter Git.
- [x] Dispatch one independent whole-branch reviewer using source diff, approved design, plan, evidence and ledger. Fix important findings test-first; report limitations and deferred minor findings.
- [x] Commit verified changes, record SHA, rollback instructions and actual staging links in Persian. Do not push, merge, freeze or enter deferred roadmap steps 3/5/6.
