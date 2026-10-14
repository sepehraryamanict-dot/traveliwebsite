# Release 1 coverage and remaining work — 2026-10-14

The first-user plan has nine completed tasks. This is a verified vertical slice, not completion of the entire Release 1 or Master Blueprint. Do not derive a whole-project completion percentage from its nine checkboxes or from the number of routes.

At the owner's explicit request on2026-10-14, the effort-weighted software construction estimate after inventory/cart acceptance is80%±5,20% remaining; see release-1-progress.md for weights and external-launch exclusions. The commerce-contracts foundation and actual inventory/cart flow are tested (commerce-contracts.md, inventory-cart.md). The latter earns an estimated5 points; immutable physical orders/payment/delivery and photo sales remain open.

Authority: Build Brief v1.0 governs the implementation baseline and prioritizes the first-user slice before expanding breadth. The Decision Log and the Roadmap's governing Release 1 amendment describe Core Product plus Limited Commerce. Journey, Experience, basic Search and simple product/photo sales were not automatically removed from Release 1 by completing the first-user plan. Historical frozen/pending text does not override the Build Brief. The narrative implementation is now acceptance-verified; simple commerce remains an open scope gap.

| Capability | Current implementation | Remaining boundary |
| --- | --- | --- |
| Identity and membership | Registration/login, Public/Exclusive/VIP, server authorization | Production administration and account UX beyond the current slice |
| Subscription upgrade | Persisted orders, authenticated local callbacks, replay protection | Approved provider, pricing, financial policies; not physical-product checkout |
| Managed stock and personal cart | `/fa/admin/inventory`, real bounded/audited stock; `/fa/cart`, owner-only persisted quantities, approved pricing/link eligibility, retained version conflicts and privacy/restore acceptance | Cart does not reserve stock; immutable product orders, checkout/payment/refund/delivery remain next |
| Gallery | Public/locked/entitled content and controlled media access | Real imagery/media storage; photography sale/license journey |
| News and travel offers | Published Persian lists/details, metadata, sitemap | Actual editorial content; offers are not booking/reservation functionality |
| Editorial CMS | `/fa/admin/content` and editor, five-state publication, preview, audit and revisions; verified separate guarded six-stage `/fa/admin/narratives` | Remaining scoped page types and approved content |
| Privacy | Consent, export/deletion, retention controls | Approved wording, legal retention/holds and production scheduling |
| Operations | CI definition, clean verification, probes, logs, local cold restore proof | External hosting/monitoring, managed backup/PITR/load/CWV; dependency risk remediation |
| Jeweli and Travel Shop | Verified shared persisted model, immutable publication, public lists/details/media, guarded product manager and production taxonomy bootstrap; clean gate passed on 2026-10-13 | Real assets/copy/prices, simple product sales and external launch gates |
| Journey and Experience | All six tasks verified: persisted snapshots/revisions, six-stage review, shared live-parent visibility, public lists/details/relationships/media and guarded manager;150 units/36 native/restore1/browser33/build0 across full current suite, with recorded browser retry | Approved narrative copy/media; production capacity |
| Basic search | Verified /fa/search over live news/travel offers, both catalogs, anonymous-public gallery and parent-aware published narratives; filters, sort, pagination, Persian normalization, noindex and private/draft exclusion | Larger-corpus search provider/performance |
| About/contact and other Blueprint pages | Verified canonical About Eli/Contact, managed two-slot CMS, shared footer, snapshot SEO/search/sitemap and guarded publication/edit/archive | Approved real brand/contact copy; other scoped Blueprint pages after narrative implementation |
| Dashboard ecosystem | Unified Admin dashboard with guarded real publication statistics and shared CMS/product navigation; account privacy/subscription screens exist | User dashboard beyond existing account screens; supplier platform is later scope |

The owner chose **catalog first**, ahead of the unified Admin dashboard, on 2026-10-12 and approved its written design and Native plan. All seven catalog tasks passed acceptance on 2026-10-13 after one independent review and a regression-tested fix pass. This work did not require real payment/email credentials.

Recommended delivery sequence:

1. Catalog/details/product administration and the unified Admin entry point are implemented and browser-verified; the remaining delivery slices below remain open.
2. Managed About Eli/Contact pages are implemented and acceptance-verified with the existing CMS. Owner supplies approved copy through the manager; no biography/contact facts were invented.
3. Journey/Experience and its relationships are implemented and acceptance-verified (narrative.md). Real stock/eligibility/personal cart are now implemented and accepted (inventory-cart.md). Next build a separate immutable physical-product order aggregate, reservation/release/commit, verified/idempotent payment, compensation/refund and delivery. Photography sales require explicit rights and entitlement delivery. Use local adapters without waiting for vendors; subscription-only orders are not physical-product orders. Basic public search extends through the shared narrative visibility projection.
4. Extend account navigation/dashboard around the implemented modules; keep the unified Admin content/product dashboard and product editing operational.
5. Connect approved providers and real assets/content, validate legal/commercial configuration and complete external deployment, monitoring, backup and performance gates.

Each slice includes its UI, persistence, authorization, management path, SEO where public and meaningful tests. Avoid building all screens first and all backend later. Auction, reservation, supplier settlement and advanced AI remain post-Release-1 per the governing roadmap amendment; English beyond coming-soon remains deferred by the Build Brief.

Local source evidence: Build Brief sections 4–7; first-user implementation plan Tasks 1–9; Master Blueprint chapters 3 (Administration), 16 (Product) and public navigation; Backend Contract sections 3.17–3.19 (shared Commerce/Product business truth); Roadmap governing amendment “Release 1 Approved Scope”. Verified execution evidence is in verification.md, ux-brand.md and restore-verification.md.
