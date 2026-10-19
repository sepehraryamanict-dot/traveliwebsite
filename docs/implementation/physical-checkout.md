# Physical checkout — accepted 2026-10-14

The physical-product order slice is implemented and locally accepted. Base c3810dd; branch codex/physical-checkout. Commits45be8b9 (contracts), ef04370 (durable orders/reservations/verified settlement), f736c34 (private UI/operational integration) and9d08ac2 (shipping-preserving quote recovery). This completes this slice, not all Release1 software or public-launch readiness.

## Delivered behavior

Cart → /fa/checkout → /fa/account/orders/[id], with owned history at /fa/account/orders. The server reviews approved product prices/publication/relationships, stock, cart version and a canonical quote digest before confirmation. Confirmation atomically records immutable financial, line-item and shipping snapshots, reserves stock for15minutes and clears only the checked cart. Same-owner identical request retries replay the existing order; changed inputs conflict.

Verified local success commits reserved units once. Failed payment, cancellation and expiry release once. Late verified success after release records REFUND_REQUIRED without consuming released stock or claiming a refund occurred. Provider-event uniqueness, exact amount/currency/reference verification and immutable database records protect financial evidence. Existing subscription orders remain separate.

Private pages/actions require a fresh owner guard, are noindex, reject forged financial fields and expose string-only money DTOs. Local creation/simulation are disabled in production or with an external provider selected; existing owned receipts stay readable. Stale quote recovery refreshes summary/version/digest together, keeps all five shipping fields and requires explicit confirmation of the new total. Addresses are absent from URLs and diagnostic logs.

Deletion releases pending reservations and removes account access while retaining immutable financial evidence. Owner export includes only that owner's physical orders. The continuous expiry worker runs without payment credentials; the local preview supervises it beside Next. Read the operational prerequisites and limits in [physical-orders.md](../runbooks/physical-orders.md).

## Fresh acceptance evidence

Independent snapshot: C:/Users/weedo/AppData/Local/Temp/traveli-web-clean-OgNBWO; Node24.19.0. Started2026-10-14T19:21:31.565Z, completed2026-10-14T19:46:24Z. Every one of13 recorded stages exited0: locked npm ci, Prisma generation, lint, typecheck, all183 unit tests/52 files, all52 real PostgreSQL tests/15 files, one cold physical restore, five browser batches (12+7+10+6+4=39 tests across all17 discovered browser files), and production build. No filters, skips, timeout changes or dependency substitutions were used for this final run.

[Clean result](evidence/2026-10-14-physical-checkout/clean-result.json), [executable source equality](evidence/2026-10-14-physical-checkout/source-proof.json), [complete browser coverage](evidence/2026-10-14-physical-checkout/browser-coverage.json), [restore proof](evidence/2026-10-14-physical-checkout/restore-result.json) and all raw stage logs are stored together. All308 inputs outside docs/ (except generated next-env.d.ts) match the tested snapshot byte-for-byte; aggregate SHA256 d751863ef26d6507cb4919df17476a5b68bb7e68cd159d82d517af2727a4c38e. Documentation, generated next-env.d.ts and ignored local runtime files are explicit exclusions; the clean result separately records its original full snapshot hash.

The restore drill preserves fingerprints of every table, ten migrations, paid subscription and physical receipts, verified events, immutable snapshots and committed stock. Native tests reproduce last-unit races, stale price/publication, request/event replay mismatch, release/late success, deletion/export and four actual CMS actor-FK deadlocks. FOR NO KEY UPDATE owner locks retain mutual exclusion while allowing FK KEY SHARE; all four deadlock regressions pass.

Fresh390px checkout, validation and receipt screenshots were actually inspected: readable RTL, bounded inputs/totals/buttons, no observed clipping. [Inspection and hashes](evidence/2026-10-14-physical-checkout/visual-inspection.json). Development indicators and fictional disposable fixture content remain visible; these images do not certify owner content, design-reference fidelity or production CWV.

## Review and unsuccessful attempts

One fresh read-only whole-branch reviewer found no Critical defect, one Important shipping-loss defect and one Minor history-pagination limitation. The Important defect was proven RED (recipient became empty after recovery), then fixed GREEN with all five values retained, refreshed total and successful confirmation without re-filling. All183 units passed after the fix; both browser cases and the final complete clean gate passed. [Review](physical-checkout-review.md) and [decision ledger](physical-checkout-ledger.md).

Earlier browser attempts included incorrect existing registration selectors, a duplicate metadata assertion, a route-announcer alert collision and a textarea-label query failure. The latest duplicate-metadata attempt was retained, then an unchanged-application diagnostic run showed one HEAD noindex/canonical and passed; the fresh clean run passed those same strict assertions. No metadata workaround or relaxed assertion was introduced. Raw failed attempts are retained separately and never counted as passing gates. A stale pg_stat_activity transaction snapshot was corrected before reproducing and fixing genuine deadlocks.

## Owner preview and data preservation

Preview remains http://127.0.0.1:3000 using the same R1TdaW database on55567. Verified cold backup: .local/backups/physical-checkout-before-1792004434324. Additive migration10 and generated client deployed without seed/reset; every preexisting table count/hash stayed unchanged. Owner smoke during concurrent cold compilation exceeded45s on some requests; only the verified Next web process was restarted, with the database preserved. After cold compilation, all seven unchanged health/public/private smoke checks passed at19:34:57Z. Both earlier unsuccessful smoke records are retained alongside the successful proof. No cache deletion or database reinitialization was used.

## Remaining software and launch inputs

Next priority: owned fulfillment/delivery and explicit refund-review/execution workflow, followed by photography license/entitlement sales, account refinement and final packaging. REFUND_REQUIRED is a follow-up flag, not completed compensation. History currently lists the newest100 orders; pagination is a deferred Minor for account refinement, while older owned receipts remain stored/readable by URL.

Production sales remain gated on approved real provider adapters/credentials, commercial currency/tax/shipping/refund/invoice policies, financial retention/legal wording, actual stock and approved published relationships/content/assets. External hosting/TLS, process supervision, monitoring ownership, managed encrypted backup/WAL/PITR and measured load/CWV/capacity acceptance remain external inputs. The locked install still reports the previously known eight high dependency audit findings; no forced incompatible upgrades were applied. Local restore evidence does not certify deployed RPO/RTO or production readiness.
