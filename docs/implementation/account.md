# Unified owner account — 2026-10-15

Dashboard /fa/account connects name/profile, current membership, physical orders, photo orders, acquired licenses and privacy. Counts come from the owner database; membership uses current expiry/grace rules and scoped grants. Admin shortcut is based on fresh roles and every Admin destination guards again.

Profile changes only a trimmed1–120-character name under the shared owner-row lock. Email/owner/role fields and duplicate inputs are rejected. Audit records changed field names without retaining the typed name. Supported deletion blocks dashboard/profile reads and writes. Concurrent name edits use documented last-write-wins.

Physical history adds20-row owner-filtered createdAt/id keyset pages and controlled invalid-cursor recovery while preserving the old list API. Photo orders/licenses share the cursor codec and existing owned receipts/download guards. Common account navigation supports Persian RTL, keyboard and mobile.

Acceptance completed2026-10-15T15:32:00Z: typecheck0,231 units/64files,5 focused real PostgreSQL tests,lint0,2 real browser flows,13 owner-preview checks and355 exact source inputs. The browser traversed account→profile→membership→physical/photo history→paid license/download→privacy; tested equal-time older history, invalid-cursor recovery, single private robots metadata, keyboard/mobile width and a fresh screenshot. Mobile image inspected. Raw missing-module REDs, reader-Pick type failure and GREEN evidence are retained under evidence/2026-10-15-release-1-completion/task5.

Local construction is estimated98%; final reliability review, complete fresh regression/build and packaging remain. Real external providers, commercial rights/terms and production operations remain launch inputs.

Final whole-source acceptance is complete:237 units,78 native tests,restore1,46 browser cases and all13 clean gates exit0. See release-1-completion.md.
