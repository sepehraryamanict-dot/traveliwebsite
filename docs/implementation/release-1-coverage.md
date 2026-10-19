# Release 1 coverage and remaining work — 2026-10-15

The first-user plan and subsequent approved catalog, CMS, narrative, physical/photo commerce and account plans are complete. Approved local Release1 software is accepted at **100%,0% remaining** after all fresh acceptance gates; see release-1-completion.md and release-1-progress.md. The entire Master Blueprint and external business launch are separate boundaries.

Authority: Build Brief v1.0 governs the implementation baseline and prioritizes the first-user slice before expanding breadth. The Decision Log and the Roadmap's governing Release 1 amendment describe Core Product plus Limited Commerce. Journey, Experience, basic Search and simple product/photo sales were not automatically removed from Release 1 by completing the first-user plan. Historical frozen/pending text does not override the Build Brief. Narrative and limited local commerce are now implemented; real external launch is a separate acceptance boundary.

| Capability | Current implementation | Remaining boundary |
| --- | --- | --- |
| Identity and membership | Registration/login, Public/Exclusive/VIP, fresh authorization, unified account/profile/membership dashboard and owner history | Real identity/email providers and approved commercial membership settings |
| Subscription upgrade | Persisted orders, authenticated local callbacks, replay protection | Approved provider, pricing, financial policies; not physical-product checkout |
| Managed stock and personal cart | `/fa/admin/inventory`, real bounded/audited stock; `/fa/cart`, owner-only persisted quantities, approved pricing/link eligibility, retained version conflicts and privacy/restore acceptance | Cart alone does not reserve stock; accepted physical checkout now reserves/settles/releases; fulfillment/refund and photo rights are now separately accepted |
| Physical orders and checkout | `/fa/checkout`, immutable receipts,20-row scoped history,15-minute reservations, verified local settlement, manual preparation/shipment/delivery and reviewed idempotent full pre-shipment refunds with stock conservation | Real payment/refund/carrier and approved commercial/return policy; no partial or post-shipment refund offer |
| Gallery | Public/locked/entitled viewing, immutable published photo terms, local purchase, owner receipts/licenses, protected original issuance and reviewed pre-first-delivery refund | Real imagery/rights/private storage and approved license/refund terms; simple nonexclusive licenses only |
| News and travel offers | Published Persian lists/details, metadata, sitemap | Actual editorial content; offers are not booking/reservation functionality |
| Editorial CMS | `/fa/admin/content` and editor, five-state publication, preview, audit and revisions; verified separate guarded six-stage `/fa/admin/narratives` | Approved real editorial content; future page-type extensions |
| Privacy | Consent, export/deletion, retention controls | Approved wording, legal retention/holds and production scheduling |
| Operations | CI definition, clean verification, probes, logs, local cold restore proof | External hosting/monitoring, managed backup/PITR/load/CWV; dependency risk remediation |
| Jeweli and Travel Shop | Persisted model, immutable publication, public lists/details/media, guarded product manager, stock/cart/physical fulfillment/refund interfaces and taxonomy bootstrap | Real assets/copy/prices and external launch gates |
| Journey and Experience | All six tasks verified: persisted snapshots/revisions, six-stage review, shared live-parent visibility, public lists/details/relationships/media and guarded manager;150 units/36 native/restore1/browser33/build0 across full current suite, with recorded browser retry | Approved narrative copy/media; production capacity |
| Basic search | Verified /fa/search over live news/travel offers, both catalogs, anonymous-public gallery and parent-aware published narratives; filters, sort, pagination, Persian normalization, noindex and private/draft exclusion | Larger-corpus search provider/performance |
| About/contact and other Blueprint pages | Verified canonical About Eli/Contact, managed two-slot CMS, shared footer, snapshot SEO/search/sitemap and guarded publication/edit/archive | Approved real brand/contact copy; broader Blueprint extensions are separate scope |
| Dashboard ecosystem | Unified Admin dashboard/CMS/catalog/inventory/orders/photo management and unified owner dashboard/profile/membership/history/licenses/privacy | Supplier platform is later scope; approved content and external operations remain |

The owner chose **catalog first**, ahead of the unified Admin dashboard, on 2026-10-12 and approved its written design and Native plan. All seven catalog tasks passed acceptance on 2026-10-13 after one independent review and a regression-tested fix pass. This work did not require real payment/email credentials.

Recommended delivery sequence:

1. Catalog/details/product administration and the unified Admin entry point are implemented and browser-verified; subsequent approved delivery slices are also accepted.
2. Managed About Eli/Contact pages are implemented and acceptance-verified with the existing CMS. Owner supplies approved copy through the manager; no biography/contact facts were invented.
3. Journey/Experience, stock/cart, immutable physical checkout and fulfillment/refund operations are accepted (narrative.md,inventory-cart.md,physical-checkout.md,order-operations.md). Photo terms/publication/purchase/licenses/download/refund are implemented with focused native/browser acceptance (photo-commerce.md). REFUND_REQUIRED remains follow-up evidence until an actual verified refund succeeds. Basic search uses shared visibility projections.
4. Unified account/navigation/profile/membership and scoped older history are implemented (account.md). Final fresh whole-source regression/build, exact-source verification and release packaging passed; see release-1-completion.md.
5. Connect approved providers and real assets/content, validate legal/commercial configuration and complete external deployment, monitoring, backup and performance gates.

Each slice includes its UI, persistence, authorization, management path, SEO where public and meaningful tests. Avoid building all screens first and all backend later. Auction, reservation, supplier settlement and advanced AI remain post-Release-1 per the governing roadmap amendment; English beyond coming-soon remains deferred by the Build Brief.

Local source evidence: Build Brief sections 4–7; first-user implementation plan Tasks 1–9; Master Blueprint chapters 3 (Administration), 16 (Product) and public navigation; Backend Contract sections 3.17–3.19 (shared Commerce/Product business truth); Roadmap governing amendment “Release 1 Approved Scope”. Verified execution evidence is in verification.md, ux-brand.md and restore-verification.md.
