# Native execution — docs/superpowers/plans/2026-10-13-public-search.md

Baseline: 598a980. Native feature checkout, dedicated traveli-web repository. Prior tasks remain complete.

Ruling: execute the scoped search already required by Release 1 under the owner's continued-build authorization; no new business facts or renewed design permissions needed. Cost if wrong: entity coverage is limited to implemented modules and must not be advertised as the complete discovery ecosystem.

Ruling: retain the active feature checkout and owner preview rather than move code out of the visible project. Create codex/public-search branch without resetting data/files. Cost if wrong: local preview sees in-progress edits, so no task is marked complete before focused tests.

Pre-flight: Task1 SearchDocument/validated query → Task2 adapter and Task3 server page; pure/public-only contract matches. Task2 provider → Task3 catches failures generically; empty/invalid input bypasses provider. No schema or monetary interfaces affected.

Task 1: complete. RED missing search module; GREEN 7 focused tests, including literal metacharacters, Persian variants, no scan on malformed/empty input, stable rank/sort, bounded pages and safe URL context. Command: node node_modules/vitest/vitest.mjs run src/modules/search/search.test.ts. Commit accompanies this entry.
Task 2: complete. RED missing local-provider module with native disposable PG; GREEN 3 real-PG tests (strict public gallery projection, content and product publication snapshots retained under editing and withdrawn on archive), typecheck exit0. Logs .local/search-adapter-red.log / green.log; commit accompanies this entry. Owner cluster untouched.
Task 3: pending.
