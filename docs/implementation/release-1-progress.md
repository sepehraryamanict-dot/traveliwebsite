# Release1 construction — 2026-10-15

**100% of approved local Release1 software is accepted; 0% required local implementation remains.** This effort-weighted scope follows the Build Brief and approved plans, with replaceable deterministic adapters. It does not represent the entire Master Blueprint or production launch readiness.

| Software work package | Share | Accepted | Remaining |
| --- | ---: | ---: | ---: |
| Core, identity/membership, content/CMS, gallery, search, privacy and local operations |50|50|0|
| Catalogs, narratives/public pages and Admin |20|20|0|
| Unified account/profile/membership/history |5|5|0|
| Physical/photo commerce, stock/cart/payment/refund/delivery rights |20|20|0|
| Integration, regression and release packaging |5|5|0|
| Total |100|100|0|

Fresh uninterrupted npm run verify:clean completed 2026-10-15T16:53:18.219Z: all13 stages exit0,237 unit tests/65 files,78 PostgreSQL tests/19 files,1 cold restore and46 browser cases/20 files, plus lint,typecheck and production build. All376 nondocument inputs match the tested installation. Owner smoke13+10 and three freshly inspected mobile images passed. See [final acceptance](release-1-completion.md) and archived raw evidence.

Two Important review findings were fixed with observed RED/GREEN tests. The old refund fault-injection gap is resolved. One Minor remains: Admin receipts display an owner-only download link that correctly denies another owner's download.

External launch still requires approved content/rights/commercial policies, real provider adapters and contract verification, hosting/TLS/secrets/monitoring, production backup/PITR/load verification and dependency remediation (8 high npm notices). The diagnosed development cold-cache timeout was resolved in the acceptance harness without raised deadlines or skipped assertions; this is not a production latency certificate. See [launch inputs](../runbooks/release-1-launch-inputs.fa.md).
