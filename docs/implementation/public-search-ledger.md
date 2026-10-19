# Native execution — docs/superpowers/plans/2026-10-13-public-search.md

Baseline: 598a980. Native feature checkout, dedicated traveli-web repository. Prior tasks remain complete.

Ruling: execute the scoped search already required by Release 1 under the owner's continued-build authorization; no new business facts or renewed design permissions needed. Cost if wrong: entity coverage is limited to implemented modules and must not be advertised as the complete discovery ecosystem.

Ruling: retain the active feature checkout and owner preview rather than move code out of the visible project. Create codex/public-search branch without resetting data/files. Cost if wrong: local preview sees in-progress edits, so no task is marked complete before focused tests.

Pre-flight: Task1 SearchDocument/validated query → Task2 adapter and Task3 server page; pure/public-only contract matches. Task2 provider → Task3 catches failures generically; empty/invalid input bypasses provider. No schema or monetary interfaces affected.

Task 1: complete. RED missing search module; GREEN 7 focused tests, including literal metacharacters, Persian variants, no scan on malformed/empty input, stable rank/sort, bounded pages and safe URL context. Command: node node_modules/vitest/vitest.mjs run src/modules/search/search.test.ts. Commit accompanies this entry.
Task 2: complete. RED missing local-provider module with native disposable PG; GREEN 3 real-PG tests (strict public gallery projection, content and product publication snapshots retained under editing and withdrawn on archive), typecheck exit0. Logs .local/search-adapter-red.log / green.log; commit accompanies this entry. Owner cluster untouched.
Task 3: complete. Page/SEO RED (missing page + index true); focused14 GREEN, independent review fix94 GREEN; clean install/generation/lint/typecheck,94 units,30 native-PG integrations,1 restore,26 browsers and production build all exit0. Frozen corrected source Or9p0u matches201 executable inputs SHA25641f41c2e634a77e8fcacf14df4be3b8165d6d8686dfc1b5c08d6e2fc1843b646. Desktop/mobile screenshots visually inspected. Evidence docs/implementation/evidence/2026-10-13-public-search. Initial browser process exit1073807364 after11 passes interrupted without assertion summary; successful full26 + build resumed same frozen source with standard timeouts/configuration. Keep both attempts, do not count partial run as complete.

Final independent review: public_search_review (gpt-6-astra), read-only; no Critical/publication leak. Two Important validation findings reproduced RED (diacritized length and explicit empty controls), fixed GREEN; all94 units pass. Minor keyboard test coverage added to already planned browser acceptance without changing product behavior; no per-task agents or second review.

Final: fixed normalized length boundary — effective Persian query length test RED→GREEN; explicit empty controls test RED→GREEN; suite94/94. Raw safety cap400 permits100 diacritized letters while bounding input work; form shares the same raw cap.

Ruling: apply the effective 2–100-character boundary after normalization, with a400-character raw safety bound — Persian diacritics must not invalidate an otherwise valid query; cost if wrong: exceptionally dense combining-mark input beyond400 is rejected despite a shorter normalized term.

Final review scope rulings: large-corpus performance and over120000-result navigation not certified by this bounded local adapter; future narrative entities are not fabricated; existing gallery/media entitlement behavior retained; actual rendering/gates verified by implementer, not read-only reviewer. Cost if wrong: growth beyond the current corpus requires replacement/indexing; discovery remains incomplete until those engines ship.

First clean candidate Zz3QFK was superseded/stopped after review before integration finished; its application validation was not acceptance of the corrected source. Owner port3000/data unchanged. Final corrected clean run follows.

Local preview was also stopped during process interruption. Resume helper initially blocked on inherited PostgreSQL output pipes despite ready database and exited pg_ctl; corrected startup to file-backed stdout/stderr (no pipe wait), then resumed Next. Current local logs .local/preview-persistent.log / preview-persistent-error.log; runner .local/preview-runner.mjs, PG existing run-R1TdaW/55567. No initdb, migration, or seed on owner data. Hidden launcher stores logs inside child rather than redirecting the parent tool output. Production hosting remains separate.
