# Catalog review and executor decisions — 2026-10-13

One independent fresh-context review inspected `e0e82f8..9154dba` read-only. No Critical findings. No second reviewer was dispatched. Review does not replace execution evidence; complete acceptance is recorded in catalog-verification.md.

| Finding | Decision and verification |
| --- | --- |
| All-categories selection produced invalid/empty results | Fixed. A single empty GET category redirects to the base catalog; repeated/malformed values remain invalid. Browser regression observed RED then GREEN for both stores. |
| Unsupported gallery and other-store public media could be selected/published | Fixed. Provider-declared storefront ownership is shared by selection, create/edit/publish checks and public media resolution. Database regression observed RED then GREEN, with no losing product/revision/audit. Snapshot isolation now edits between two supported Jeweli assets. |
| Fresh production installation had no category provisioning operation | Fixed. `npm run catalog:categories -- APPROVED_CONFIG.json` provisions a strict taxonomy transactionally, preserves identity, audits changes and is repeatable in production without sample products/media. Database regressions observed RED then GREEN. |
| Manager filtering and links to the active public revision were missing | Completed from the approved spec, following the owner's explicit request to execute without remaining defects despite the review's Minor grade. Browser and query regressions observed RED then GREEN. Links use `publishedSlug`, including after draft slug edits. |
| Product detail lacked its category backlink | Completed from the approved spec. Browser regression observed RED then GREEN. |

Post-fix focused gates: 76 units, nine catalog/Admin browser tests, nine publication/media/provisioning database tests, lint and typecheck passed. Supplemental real-database concurrent-publication smoke passed: one winner, one CONFLICT, version/published revision 4, four revisions and four scoped audit events. Whole clean acceptance subsequently passed: nine successful stages, 76 units, 27 database tests, one restore drill, 21 browser tests and production build. See catalog-verification.md for the tested source hash and retained failed attempts.

## Decisions on review limits

- Physical checkout, stock, delivery, refunds and supplier settlement remain separate approved-scope work. Cost: a later sales slice and commercial rules are required.
- Real photography, commercial copy/prices and production media providers remain launch inputs. Unsupported selection itself was fixed. Cost: real assets/provider validation before launch.
- Generic category CRUD is unnecessary for this slice; validated operator configuration now provisions taxonomy. Cost: add a manager UI later if editorial ownership needs it.
- Unified dashboard, public search, Journey/Experience and English beyond coming-soon remain separate scope. Cost: later feature slices.
- Existing Content-manager behavior is unchanged beyond reciprocal navigation. Cost: its separate improvements remain open.
- Hosted deployment, load/CWV targets, managed backup/PITR and external credentials are not certified by local proof. Cost: external acceptance still required.
- Public media is owned by one provider-declared storefront. Cost: any future sharing policy needs explicit eligibility and acceptance changes.
- Edit actions discard supplied immutable SKU/storefront while the strict domain parser rejects such fields. Identity remains immutable and the browser editor does not offer those controls. Cost: stricter action feedback may be added if needed; no write bypass exists.
- Reviewer did not execute concurrent publication or full acceptance. Executor ran an isolated concurrent-publication smoke, and requires the complete clean gate. Cost: no acceptance claim until every step passes.
- Webpack is the documented browser-test fallback for this host's Turbopack HMR failures. Production build remains mandatory. Cost: Turbopack-specific compatibility requires separate future verification.
- Eight pre-existing high dependency-audit findings remain; no forced breaking dependency changes were made. Cost: separate dependency remediation and launch risk decision.

## Operational rulings retained

- Continue in the owner's dedicated repository and feature branch rather than relocate its Native workspace. If isolation becomes insufficient, create an app-managed worktree before unrelated edits.
- Generate Prisma and run acceptance in an independent fresh install while the root engine DLL is held by the preview. If verification fails, inspect evidence and leave the task incomplete; do not overwrite the loaded engine.
- Export-expiry tests compare retained rows and request-scoped evidence, permitting unrelated concurrent audit appends. If insufficient, expand scoped assertions; production privacy logic was not changed.
- Classify development fixtures in a trusted audited transaction before normal service publication. If classification needs a stricter revision boundary, move it into a trusted repository seed path; retained revisions remain immutable.
- Restart the absent Native preview with a new disposable cluster, leaving old clusters untouched. If old owner-entered data is needed, recover its cluster before retaining new data. An accidental root focused run on port 3001 was retained as failed evidence and replaced with isolated GREEN proof.
- Normalize empty public facets by redirect instead of weakening the domain parser. If expectations change, revisit normalization and canonical/index behavior together.
- Complete the spec's missing filters/backlinks in the single fix pass under the owner's scope. Cost: additional focused-test time, without introducing another feature slice.
- The integrated first-user browser journey gets 120 seconds after the same frozen application passed all assertions in about 84 seconds; the old 60-second cold-development budget failed. Other test limits and all assertions are retained. Cost: production latency still needs independent measurement.

No in-scope review convenience was deferred. The ongoing local project stays on `codex/product-catalog`; merge/push/publishing are not part of the requested Native implementation.
