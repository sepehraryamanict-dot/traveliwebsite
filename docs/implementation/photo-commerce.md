# Photo commerce implementation — 2026-10-15

Release1 completion Tasks1/2 are committed; Task3 backend gates have passed. Public purchase/Admin/account interfaces belong to Tasks4/5 and are not yet complete.

Implemented boundaries: immutable exact-money quote and acquired license terms, one active owner/offer acquisition, verified idempotent payment callbacks, compensation-only late/deleted-owner payments, private original delivery with final owner/refund reauthorization, reviewed full development refunds and owner-scoped privacy export/deletion. Membership viewing does not grant an original-download right. Paid snapshots survive membership expiry and publication withdrawal.

Final independent Task3 run passed generation/typecheck,71 real PostgreSQL tests/18files,211 unit tests/60files,lint and one cold physical restore, completed2026-10-15T14:49:29Z. The browser-prefetch regression first failed200vs403 then passed all5 route tests. Exact source equality is checked by the Native completion command; raw evidence is retained under evidence/2026-10-15-release-1-completion/task3.

Cold restore covers12 migrations and every table fingerprint, paid photo order/license/payment evidence, approved refund state, blocked delivery while a refund is approved, immutable financial records, resumed refund/revocation and idempotent repeat. Local deterministic original bytes are separate from public previews.

First delivery is recorded after storage succeeds and final authorization completes, before HTTP emits bytes. It cannot prove that a client saved the file; interrupted transport after issuance requires a commercial support policy before real sales. HEAD/cross-site/speculative prefetch requests do not issue an original. API clients must supply the approved origin context.

Software completion remains estimated90%,10% remaining until the photo and account interfaces and final acceptance gates pass. Real imagery/rights, approved license/refund terms, real payment/storage/refund adapters and production deployment/operations remain external launch inputs. No real payment or external publication is performed here.
