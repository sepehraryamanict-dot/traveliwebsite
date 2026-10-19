# Journey and Experience implementation — 2026-10-14

Status: all six narrative tasks completed and acceptance-verified. This report does not declare whole Release1 complete.

Public routes: `/fa/journeys`, `/fa/experiences` and their published slug details. Admin: `/fa/admin/narratives` and guarded editors. Both kinds use a separate durable Narrative aggregate, immutable revisions/audit and the six-stage internal/media/SEO publication workflow. Identity and kind cannot be changed; editing preserves the approved public snapshot, while archiving withdraws it. Text, selected parents/related targets and cover survive controlled action failures, including stale edits.

An Experience requires at least one live published Journey from its approved definition to remain publicly visible. Removing the final parent suppresses detail/list/search/sitemap immediately; another live parent keeps it public. Republishing a parent restores the already-approved child without rewriting child history. Related products, public gallery images, news and travel offers are hydrated from current public fields and derived routes. Gallery links target the selected image anchor. Optional covers use a public-media check and deterministic provider allowlist; guessed/private targets fail closed.

Persian SSR pages use the approved white/turquoise/pink/yellow brand, responsive shared navigation, safe escaped text, canonical metadata and structured data. Empty collections remain noindex and are excluded from sitemap until visible content exists. No destination facts, biographies, production narratives or real commercial prices were invented. The owner preview consequently remains empty until approved narrative content is created through the manager.

## Final verification

Fresh isolated snapshot `C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-Qr3sUe`: npm ci, Prisma generation, lint and typecheck exited0;150 unit tests,36 real-PostgreSQL integration cases and1 cold restore case passed. Every browser spec was automatically discovered and recorded once across four independent database batches:12,4,9 and8 passing cases,33 total across15 files. The production build exited0. Existing per-test/process limits remained unchanged.

The first batch3 attempt passed6, failed2 and skipped1. The narrative test clicked review before an already-Draft save had completed; waiting for the persisted version increment fixed its sequencing. The unchanged privacy test had an ECONNRESET after account deletion; on replay it passed, including both401 checks. Lint/typecheck and batches3/4 plus build were rerun in the original fresh installation after the test-only correction. Runtime, unit and native-test inputs were unchanged. This is complete passing evidence with a recorded retry, not a claim of an uninterrupted all-green first attempt. Original failed result/logs and interrupted installation logs are preserved.

Evidence: `evidence/2026-10-14-narrative/clean-result.json`, raw per-step logs, `first-attempt/`, `browser-coverage.json`, owner deployment/fingerprint/smoke records and screenshot-origin metadata. All264 non-document inputs match the tested snapshot byte-for-byte; SHA-256 `28f11c69f8a27b2542ee3d99627a3f774218f72b92c36307b228bcc619a01a69`. Documents and generated next-env are explicitly excluded from this final source proof; the initial installation sourceHash predates the recorded test-only correction.

Both actual browser screenshots were visually inspected:390px mobile and1440px desktop, legible RTL typography, approved brand colors, working related cards/footer and no clipping or horizontal overflow. They contain deliberately labelled disposable test copy, not owner production content. Next development indicators are visible in these raw images.

Focused TDD preceded Tasks1–5. Final fresh read-only reviewer found no Critical/Important issue; three minor findings were resolved in one RED→GREEN pass, with9 focused tests passing. Detailed findings, dispositions and declined judgments: narrative-review.md. Static review does not replace runtime acceptance.

## Preserved owner preview

Same original development cluster `.local/test-db/run-R1TdaW` on55567, owner preview at `http://127.0.0.1:3000/fa`. Cold backup `.local/backups/narrative-before-1791920042880` preceded additive migration8. All preexisting public-table row counts and hashes match before/after deployment. Preview stopped for safe Prisma generation, then resumed without initialization or seed/reset. On2026-10-14 an interrupted runner and absent preview listener were diagnosed; the same cluster and preview were resumed again. Public collections returned200 with canonical/noindex; an unauthenticated Admin request returned307 to `/fa/login`.

## Implementation rulings and costs

- Preserve continuous Native authorization without renewed routine design approval: the owner asked to build and only query missing non-configurable business facts; cost is architectural choices are supplied in written artifacts for correction rather than paused.
- Add a separate six-stage Narrative aggregate: Backend3.7 requires media/SEO review and existing Content remains compatible; cost is another editorial module to maintain.
- Keep the owner-visible feature checkout and verify in isolated installations: preserve existing preview continuity; cost is the local preview can show in-progress UI until gates finish.
- Hide a child when its last approved parent disappears without mutating its history: enforce the publication dependency; cost is parent republication can restore already-approved child content.
- Keep approved catalog discovery operational before sales dependency enforcement: this slice implements narratives rather than physical checkout; cost is catalog items can be browsed before editorial associations are populated.
- Apply the backed-up additive owner migration before Task4 discovery wiring: avoid live search querying a missing table/client; cost is a brief local interruption earlier than Task6. All existing-table fingerprints were verified equal.
- Split automatically discovered browser files into groups of4 using independent databases: the expanded suite exceeds a single600-second process cap; cost is extra startup and cross-file fixture dependencies must not be introduced. All discovered files are recorded once; discovery/partition safety has focused tests.
- Treat final reviewer concerns about ordered selections, target navigation and diagnostic traceability as acceptance defects and fix once with TDD: preserve promised behavior; cost is three focused regressions plus rerunning acceptance on corrected source. No untested product workaround or repeated review cycle.
- Preserve the current `codex/narrative` branch and owner checkout after acceptance: continuous local construction remains authorized, while no remote push/merge/publish was requested; cost is integration into another branch is deferred. The verified source and evidence are committed locally.

## Remaining scope and launch inputs

Next Release1 slice: simple product sales with server-owned cart/pricing, inventory reservation, immutable order lines, verified/idempotent payments and delivery policy; photography sales require separately specified rights/entitlement delivery. Existing subscription Orders must not silently become physical-product Orders. Then extend user account navigation around these modules. Auctions, reservation, supplier settlement and advanced AI remain post-Release1.

External launch inputs: approved narrative/product/photo copy and media, real provider adapters/credentials, approved currency/prices/tax/refund/invoice/delivery policies, legal/privacy wording, hosting/TLS/domain/database and operational ownership. Managed backup/PITR, load/CWV and production capacity still need external evidence; local cold restore is not production certification. Existing8 high dependency audit findings remain recorded remediation input; no dependency versions changed in this slice.
