# Inventory and personal cart implementation — 2026-10-14

Status: all six inventory/cart tasks completed and acceptance-verified. This completes this construction slice, not the whole Release1 or external launch readiness.

Routes: guarded `/fa/admin/inventory`, personal `/fa/cart` and add controls on both published catalog details. Stock/Cart/CartItem are real persisted records added by migration9. Stock adjustment requires Admin/Super Admin, a current expected version and a reason. Product/user row locks serialize missing-stock creation, additive cart commands and privacy deletion. SQL enforces nonnegative bounded stock, allocated<=onHand and quantity1–99; the cart additionally caps20 distinct lines. Every mutation records immutable audit metadata.

The server owns actor identity and pricing. Only approved Product snapshots with a positive settlement-currency price, available stock and an approved product association from a publicly visible Experience are addable. The shared uncached Narrative projection enforces a live Journey parent. Draft changes do not leak into the cart. Stock shortage, Product withdrawal and last-parent withdrawal suppress new adds/updates while saved unavailable rows remain removable. The cart never reserves stock and displays merchandise subtotal only, using exact monetary strings. Final order placement/fees/payment are not implemented by these pages.

Cart ownership survives refresh and sign-in, excludes other users and is included in owner-only privacy exports. Account deletion removes Cart/CartItems under the same user lock, invalidates sessions/export access and retains financial/audit history. Private routes are noindex. Public/shared and Admin navigation link the new pages; responsive Persian typography and the approved brand remain in use.

Dirty form values retain their original version through sibling saves and server re-renders. Pristine fields can refresh to current state, and an acknowledged own save advances the baseline. A conflict never silently retries or rebases typed values; a second-tab review link supports explicit reconciliation. One fresh review found this Important defect, a browser regression observed the missing conflict, and the one fix pass passed focused acceptance. Details: inventory-cart-review.md.

## Final verification

Focused Task4:175 unit tests, native inventory+privacy6, generation/typecheck/lint0. Extended Task5: native7 including actual Product archive/shortage, cold restore1 and browser4 passed after the retained-version fix. Original restore fixture RED at Stock.rows0; new fixtures and SQL-bound checks passed. Original browser attempt3 passed/1 failed on deletion navigation; the diagnostic replay asserted DELETE201 and session/export401 and passed without changing privacy runtime. The original navigation failure is preserved, not assigned an unproven cause.

Final fresh installation: `C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-Q7C44f`. npm ci, Prisma generation, lint/typecheck exited0;175 unit tests,41 real-PG cases and cold restore1 passed. All37 browser cases passed across four independent database batches12/7/9/9 covering16 automatically discovered files exactly once. Production build exited0 (66 seconds). The final clean gate passed in one run with no retry. Generation spent several minutes waiting with an outbound connection, then exited0 naturally; no generator change, skipped check or timeout extension was used. An attempted safety-checked stop found the process had already exited and stopped nothing.

The final variant exercises a dirty cart quantity across a successful sibling quantity save; it passed along with all4 inventory/cart scenarios in clean batch2. Original time limits were preserved. Raw logs, all-file coverage, restore fingerprints, deployment preservation, owner smoke, focused results/original failures and image origins are recorded under `evidence/2026-10-14-inventory-cart`. Final source proof matches all292 non-document inputs byte-for-byte to the tested snapshot: SHA-256 `4bcf1641b253d166c92d5a7cc921ca63a9902d670a1b44f59fb69755b1e641f3`. Docs, generated next-env and ignored local runtime files are explicitly excluded; the initial installation sourceHash includes documents that subsequently gained this evidence/report.

Both actual acceptance images were visually inspected:390px mobile cart and1280px inventory desktop, readable RTL controls, correct subtotal and no clipping/horizontal overflow. They show deliberately fictional disposable test products/stock and raw Next development indicators, not owner production content. No image was altered for the report.

## Preserved owner preview

The same run-R1TdaW cluster on55567 was cold-backed-up to `.local/backups/inventory-cart-before-1791960575227` before migration9. All preexisting public-table counts/hashes matched after deployment. No seeds/reset or fictional owner stock/narratives were created. Owner preview remains port3000. Anonymous smoke returned200 for Journeys/both sample details and307 to login for cart/inventory. Authorized stock/cart acceptance uses only disposable databases on3001.

Owner purchase buttons consequently remain unavailable until real stock and approved Experience/Journey product relationships are entered through management. Missing stock defaults unavailable. Production excludes development-only samples; approved real content/assets/prices are launch inputs.

## Rulings and costs

- Continue Native without renewed routine approval: existing owner authorization applies; cost is written technical choices are reviewable rather than paused.
- Cart never reserves stock and exposes subtotal only: avoid unverified commercial commitments; cost is no final checkout yet.
- Keep the owner checkout and deploy the backed-up additive schema before UI: preserve data/preview continuity and avoid missing-table queries; cost is brief local deployment downtime and isolated acceptance.
- Share uncached Narrative publication eligibility while keeping browsing: one public parent/link truth; cost is approved Experience/live Journey association required before adding.
- Resume the same interrupted fresh reviewer: preserve one bounded final pass; cost is waiting for that reviewer's capacity.
- Pair dirty values with their captured version, refreshing pristine values: prevent silent concurrent overwrites; cost is dirty sibling edits require explicit reconciliation after intervening changes.
- Keep the current local branch and owner checkout after acceptance: continuous construction remains authorized and no remote integration was requested; cost is integration/push/publication into a shared destination is deferred.

No deferred minor finding was reported. Future checkout reservation and stronger cross-Narrative transaction guarantees were declined as outside this cart slice; the next order engine must implement them.

## Remaining construction and external inputs

Next: a separate immutable physical-order aggregate, stock reservation/release/commit, idempotent verified local payment, compensation/refund and delivery management. Existing subscription orders must remain explicit subscription orders. Then photography license/entitlement sales and unified user-account navigation.

Software construction estimate is now80%±5,20% remaining under the documented effort weights in release-1-progress.md. The5-point increase represents a persisted, managed and acceptance-tested inventory/cart flow within limited commerce, not route/test counts. External launch inputs are excluded from this construction estimate.

Approved real content/media/prices and commercial currency/tax/refund/invoice/shipping policy, provider adapters/credentials, legal copy, hosting/TLS/domain/managed database and operational ownership remain external launch inputs. Managed backups/PITR, production load/CWV and capacity require external evidence. The local cold restore is not production certification. Existing8 high dependency audit findings remain a recorded remediation input; dependency versions were not changed here.
