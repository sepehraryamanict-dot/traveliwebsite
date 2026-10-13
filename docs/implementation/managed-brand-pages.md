# Managed brand pages — 2026-10-13

Scope: canonical `/fa/about-eli` and `/fa/contact`, `/fa/about` permanent alias, shared public footer, published-only metadata/search/sitemap and guarded `/fa/admin/pages`. Reserved page slots reuse the Content Domain's existing editorial workflow, revisions, audit and preview. No schema, dependency or seed changes.

Admin can create each missing draft, edit and review/approve/publish/archive it through the existing editor. Independent page and action authorization blocks non-admin access before draft queries. Duplicate/validation/concurrency errors are controlled and preserve typed fields; editor missing records return404. Public readers select only publication snapshots, so draft edits cannot replace public copy and archives withdraw it.

No biography, address, telephone or email was invented. Approved real copy is an external launch input and can be supplied through the manager without code changes. Unpublished routes show controlled empty states with noindex.

Native TDD: page contract, public renderer/discovery, guarded slot forms and editor controls were implemented after focused failing tests. Task1/2 committed individually; Task3 acceptance completed below.

Fresh read-only final reviewer `/root/managed_pages_review`: no Critical, Important or actionable Minor issues. Conditional readiness requires browser/build checks. Reviewer inspected code/tests, did not independently execute them. No second review or unrelated changes.

Clean acceptance snapshot: `C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-BlQfil`. npm ci and Prisma generation exited0. Final lint/typecheck exited0;116 unit tests,31 real-PostgreSQL integration tests and1 cold restore test passed. The full browser run had28 passing cases and1 new-test locator failure; after correcting the locator, all3 managed-page cases passed in1.7m. All29 browser cases therefore have passing evidence, but this is not a claim of a single all-green29-case run. The production Turbopack build exited0. The shared footer fix on the separate landing locale layout was included in the28-pass full run; only test locator edits followed that run. Final test-only locator edits require no database/native rerun. Raw logs and each failed attempt are preserved in evidence/2026-10-13-managed-brand-pages.

Ruling: use the existing Content Domain and owner preview checkout, with no owner database reset. Cost if wrong: preview can show in-progress UI; task completion follows tests. Missing copy stays unpublished; cost if wrong: public empty states persist until approved copy arrives. Complete this small Core Product gap before Journey/Experience and simple commerce; cost if wrong: checkout is delivered later, still within Release1.

Next priority: a separately specified Journey/Experience narrative slice, including parent publication dependencies and public relationships to existing gallery/catalog content. Then simple physical-product sales, account navigation and external launch gates; the current subscription order model must not silently become physical commerce.


Acceptance diagnosis: wrapped select option/textarea default text made exact getByLabel unsuitable. Role-based combobox/textbox locators use their correct accessible names; no time limit was increased. The first browser attempt also found the actual missing landing footer: a RED shared-layout regression test then minimal reuse of PublicFooter fixed it. New test lint formatting was corrected without product changes. Both final screenshots were visually inspected for legible RTL layout, approved colors and lack of clipping.

Source proof:225 non-document inputs match the tested snapshot byte-for-byte; SHA-256 ff0a73bcecd82c6ec9a685a5b819b7584caa42ca1df3b1a6720adc8647ff2e0e. Owner preview database was not reset, migrated or seeded. Existing8 high dependency audit findings remain the previously recorded external launch remediation input; no dependency updates were made in this slice.
