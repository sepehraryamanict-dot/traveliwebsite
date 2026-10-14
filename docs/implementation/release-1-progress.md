# Release1 construction estimate — 2026-10-14

Owner requests an explicit percentage and continuing the next priorities. Estimate: **75% constructed,25% remaining**, with an engineering uncertainty range of approximately70–80% constructed. This is a subjective effort-weighted scope estimate, not measured elapsed hours, an earned-value audit, a count of routes/tests, or a completion claim about the entire Master Blueprint.

Scope is the approved Release1 software with deterministic local adapters. Approved real content/assets, vendor connectivity, legal/commercial decisions, external hosting/TLS and production load/PITR certification are separate launch inputs; their readiness cannot be inferred from this percentage. Auction/reservation/supplier settlement/advanced AI and full English content are post-Release1.

| Software work package | Estimated share | Constructed share | Remaining share |
| --- | ---: | ---: | ---: |
| Core foundation, identity/membership, content/CMS, gallery, search, privacy and local operational controls |50|50|0|
| Catalogs, narrative engines/public pages and their Admin management |20|20|0|
| User account/dashboard refinement |5|2|3|
| Limited commerce: physical/photo sales, stock/cart/order/payment/refund/delivery rights |20|0|20|
| Final software integration/regression and release packaging |5|3|2|
| Total |100|75|25|

Completed construction is supported by the existing implementation reports and recorded gates, including narrative.md. Commerce foundations do not earn the whole commerce allocation: its shopper flow must be persisted, authorized, operational and acceptance-tested before raising that estimate. Revise these weights if concrete execution reveals materially different effort; do not manufacture precision or update percentages from new helper/test counts.

Priority sequence: commerce contracts → inventory/eligibility and server-owned cart → immutable order snapshots/verified payment and delivery/refund workflow → photography rights/entitlement sales → unified user account navigation → final software/external launch gates. These are vertical slices with UI, persistence, management and tests; vendor credentials do not block local implementation.
