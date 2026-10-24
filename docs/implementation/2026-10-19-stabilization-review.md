# TRAVELI stabilization review — v0.1.0

Date: 2026-10-19. Status: interim stabilization evidence, NOT a complete project/security audit or production readiness certificate.

## Scope and provenance

Reviewed current dirty worktree on `codex/home-navigation-redesign`, HEAD `088d710`, including unfinished origin/rating schema and tests. Existing `local-integration-2026-10-19.md` edits preserved. No owner database, original checkout, remote, or production data changed. New migrations ran only on disposable preview/test databases. Successful clean-database deployment does not prove safe migration of every populated owner database; backup/restore and populated preflight remain required.

## Priority queue and disposition

| Reference | Priority | Evidence / impact | Disposition |
|---|---|---|---|
| STAB-20261019-01 | P1 | `src/app/fa/admin/origins/actions.test.ts` imported missing `actions.ts`; full unit suite and Typecheck failed. | Fixed: authenticated server action, trusted identity, strict kind/version validation, service delegation, safe error codes and preserved form values. Three boundary tests pass. Origins administration UI remains unfinished, not claimed delivered. |
| STAB-20261019-02 | P2 | `tests/integration/souvenir-discovery.test.ts` tested mismatched geography using a nonexistent product; unrelated FK could satisfy rejection. | Fixed: real product fixture, explicit FK error, and successful matched city/province write. |
| STAB-20261019-03 | P2 | `tests/integration/retail-migration.test.ts` assumed global zero rating rows despite shared parallel database. | Fixed: removed invalid global assumption; renamed test to its actual deployed-schema/snapshot-readability scope. It is not a populated migration safety test. |
| STAB-20261019-04 | P2 | Later full regression caught `catalog-taxonomy.test.ts` snapshotting every shared product while `collection-publication.test.ts` archived its own product in parallel. | Corrected test isolation: two owned published fixtures cover Travel Shop legacy category and Jeweli; assertions no longer depend on another test's mutable products. Final rerun evidence in contact-header report. No production taxonomy mutation defect inferred from the flaky assertion. |
| Existing retail plan Tasks 3–5 | P1, OPEN | Rating schema/types/validation exist, but verified-delivered-buyer write service, throttling enforcement, aggregation, privacy integration, shopper form and ranking are not implemented. | Continue approved plan; do not expose raw rating writes or label feature complete. Reuses existing task identity rather than inventing duplicate debt records. |
| Existing retail plan Tasks 2/6 | P1, OPEN | Geography service/schema exist; admin UI and product snapshot/public discovery integration for four souvenir entrances remain incomplete. | Continue approved plan; do not infer origin or publish draft metadata. |
| Existing taxonomy report: collection covers | P2, OPEN | `collection-view.tsx` omits cover during draft preview; revoked public cover can render a broken image. Media endpoint still denies private assets. | Retained prior finding, no duplicate issue ID. Implement private authorized preview and public visual fallback with tests. |
| Existing taxonomy report: scale | P2, OPEN | Collection detail loads published Jeweli catalog before selecting members; no volume/load evidence. | Targeted batched projection and measured load test needed; no confirmed production outage claimed. |
| Existing taxonomy report: browser acceptance | P2, UNVERIFIED | Responsive rendering, keyboard/focus and visual alignment cannot be certified from HTTP/static markup. Prior browser access policy remains respected. | Authored browser checks are not claimed executed. |
| Existing taxonomy report: hidden hero copy | P3, OPEN | Hidden Travel Shop aside retains older camping/backpacking wording. | Content cleanup remains open, not a backend defect. |
| Existing taxonomy report: dependency advisories | UNASSESSED | Earlier report records advisories; no fresh dependency/security scan performed here. | Do not interpret passing regression tests as a clean vulnerability scan. |

## Reproduction and verification

- Before fix: unit run had 106 passing files / 383 passing tests and one failed suite (missing origins action); Typecheck TS2307 at the same import.
- After fix: full unit suite 107 files / 386 tests passed, exit 0.
- Full integration suite: 27 files / 107 tests passed, exit 0, PostgreSQL disposable instance.
- Fresh rerun after test-fixture corrections: two files / two tests passed, exit 0.
- `npm run typecheck`: exit 0. `npm run lint`: exit 0. `git diff --check`: exit 0 (existing CRLF notice only).
- Build: exit 0 with build-only configuration from `verify-clean.mjs`. Initial bare invocation failed for missing `AUTH_SECRET` at page collection; configuration was supplied for verification, not bypassed or weakened.
- Preview starter initially failed inside restricted environment (`uv_os_get_passwd`, ENOMEM); approved elevated launch succeeded. This is observed environment behavior, not diagnosed as an application memory leak.
- Preview: 19 migrations deployed, Next Ready. HTTP GET `/fa`, `/fa/tours`, `/fa/travel-shop`, `/fa/souvenirs`, `/fa/jeweli`, `/fa/gallery`, `/fa/stays`, `/fa/contact`: all 200. HTTP success does not certify purchase flow or visual correctness.
- Earlier commerce regression coverage remains included in the full DB suite: eligibility, cart/inventory, checkout, payment/refund and order operations. Live payment/real delivery/provider production behavior was not exercised.

## Header request (implemented after owner reply)

Final build evidence: configured `npm run build` completed with exit 0, including compilation, TypeScript, page collection and generation. Build-only synthetic settings followed `scripts/verify-clean.mjs`; no owner secrets were created or persisted. A final HTTP GET `/fa` after the build returned 200; preview remains running.

Owner subsequently approved the bounded design and supplied Instagram, Telegram and telephone. Implementation and dashboard instructions: `2026-10-19-contact-header-v0.1.0.md`. YouTube/email remain explicitly unconfigured; no destination invented. This update does not close the outstanding retail/debt queue above.

## Change log

- v0.1.0 / 2026-10-19: isolated missing action and corrected two misleading test assumptions; recorded executable evidence and mapped unfinished items to existing plan/report identities. Original documentation edits left intact. No merge, deployment, Frozen status, or blanket bug-free claim.
- Follow-up / 2026-10-19: approved Contact header implemented; later regression revealed and corrected one additional shared-database test-isolation defect (STAB-20261019-04). Earlier test totals above remain historical, not the latest-run claim.
