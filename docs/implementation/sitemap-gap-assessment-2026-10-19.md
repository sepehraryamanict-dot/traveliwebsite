# TRAVELI — Sitemap gap assessment v0.1.0

Date: 2026-10-19. Status: evidence-backed initial comparison; not a whole-project acceptance audit. No product-code or original DOCX changes in this assessment.

## Sources and authority

- Owner's current sitemap and explicit requirement for Jeweli Collections in this chat.
- Shared conversation: https://chatgpt.com/share/6ad5bea5-9c48-83ea-a901-2226f7aff1da . Retrieved successfully. Its final owner amendment replaces the older travel-shop and tour taxonomies; assistant suggestions are not independently treated as owner approvals.
- Repository overview: https://github.com/sepehraryamanict-dot/traveliwebsite . Retrieved successfully; public main showed initial source import `2fd681e`. This is not proof of equality with the running local worktree. The local worktree has no configured remote and includes pending UI changes; no fetch, remote configuration, merge or push was performed.
- Local worktree `code-worktrees/souvenir-shop`, branch `codex/home-navigation-redesign`, HEAD `6a80d8f`, plus existing uncommitted owner UI work.
- `docs/TRAVELI CODEX BUILD BRIEF v1.0.md`, sections 1, 2, 4–6: Release 1 authority, CMS/publication, provider boundaries, first-user scope.
- `docs/TRAVELI DECISION LOG v1.4.docx`, direct body paragraph 35: reservations, auction and supplier settlement excluded from Release 1. Paragraph 116: membership rationale includes discounted/last-minute travel access.
- `docs/TRAVELI MASTER BLUEPRINT v1.4.docx`, direct body paragraphs 447–448: Jewelry Collections; paragraph 478: tours connected to Experiences. `TRAVELI BACKEND CONTRACT v1.4 CANONICAL.docx`, paragraphs 1149 onward: long-term reservable Tour entity. Paragraph references count direct Word body paragraphs, not rendered pages; tables were not included in this targeted extraction.

Current owner corrections override the older sitemap taxonomy. They do not automatically authorize reversing the separate, explicit Release 1 reservation exclusion. This distinction must be resolved before implementing money-taking bookings, not before implementing tour discovery and management.

## Coverage / material gaps

IDs below belong only to this comparison, not the historical DEC/Conflict/Risk registers. No historical decision IDs have been recreated or marked approved.

| ID | Area | Observed coverage and evidence | Material missing capability | Priority |
|---|---|---|---|---|
| GAP-20261019-01 | Tours & Events | `/fa/tours` and detail routes render generic ContentList/ContentDetail; Content has title/body/published snapshots; content CMS exists | Nature/domestic/international/festivals-events categories, actual schedules, upcoming/past separation, dedicated discovery/detail experience, event-specific management and clear navigation | P0 next slice |
| GAP-20261019-02 | Jeweli | Shared managed product catalog, category filter, physical commerce; `src/components/products/catalog-list.tsx` | Supplied seed/example taxonomy only includes rings and necklaces. Earrings/bracelets/other are not provisioned there. No Collection model or curated multi-product collection relationship found. Database may have operator-provisioned extra categories; not queried in this assessment | P1 |
| GAP-20261019-03 | Travel Shop | Shared product engine and category provisioning command | Latest owner taxonomy is Hiking, Camping, Yoga & Sports, Water Sports, Gadgets & Tools. Current example/seed has Camping and Backpacking only; hierarchical subcategories and ratings are absent from inspected product model | P1 |
| GAP-20261019-04 | Souvenirs | Dedicated storefront, provenance, destination filter and commerce | Config is handcraft/food/gifts, not the latest local-souvenirs/handicrafts/organic/homemade taxonomy. Independent province/city facets and product reviews/ratings are absent from inspected domain | P1 |
| GAP-20261019-05 | Stays | Dedicated directory, type/destination/facilities filters, public snapshot, CMS; accommodation domain | Independent province/city filters and user reviews absent; province/city can be recorded as facts. Direct booking is intentionally excluded from the approved current slice, not an accidental broken feature | P1; booking needs scope approval |
| GAP-20261019-06 | Gallery | Public/locked cards, entitlement checks, membership and photo-license purchase | Current gallery page has no dedicated All/VIP/Exclusive browsing filter or province/city filter. Purchased license type inspected is non-exclusive. Single-sale exclusive ownership must not be claimed complete | P1 |
| GAP-20261019-07 | Explore | Journey/Experience list/detail and news routes exist; narrative publication engine | No dedicated destination directory, map, articles or travel-diary route found in route inventory. Naming overlap must be resolved so new routes do not duplicate Journey/Experience editorial entities | P1 |
| GAP-20261019-08 | Contact | Managed contact page, separate membership/plans and account membership | No dedicated sponsorship/collaboration/social workflows or routes found. Contact page text is not evidence of an operational intake workflow | P2 |
| GAP-20261019-09 | User system | Account, profile, membership, physical/photo orders, licenses and privacy; cart/checkout routes | Wishlist and bookings routes/modules absent. Profile/privacy cover some settings; a consolidated settings page is not present | P1/P2 |
| GAP-20261019-10 | Admin | Content/pages/narratives/products/inventory/orders/photos/photo-orders/stays | Dedicated tours management, suppliers, finance/reconciliation dashboard, analytics dashboard and central settings not present in route inventory. Existing order/refund controls do not equal a complete finance subsystem | P1/P2 |
| GAP-20261019-11 | Navigation | Tours linked inside Discover as “travel suggestions”; stays has dedicated dropdown | Tours & Events is not a first-class dedicated dropdown. Home includes suggestion cards, not a dedicated four-category tour/event section | P0 with tours |
| GAP-20261019-12 | External launch | Local adapters and documented release controls exist | Real payments/delivery, production policies, hosting and deployment evidence are separate launch gates. Neither sitemap nor local HTTP 200 certifies external production readiness | P0 before public money-taking launch |

Absence findings above are based on the inspected local route inventory, schema, category configuration and relevant modules. They are not a new exhaustive security review, runtime database inventory, or proof that every existing flow passes today. Original approval identifiers and original files remain unchanged.

## Next implementation recommendation — requires design approval

Three approaches were considered:

1. **Recommended: extend the existing canonical tour Content workflow with structured tour/event metadata and schedules.** Preserve existing Content identities, URLs and narrative links; add explicit category, related published Experience, departure/session dates and status, destination and sourced details. Reuse review/publication, version protection and audit. Public reads must use the approved snapshot, not draft metadata. Higher effort than a cosmetic route, but closes the actual source gaps without creating a competing editorial source.
2. **UI-only extension.** Add hero, menu and category links to existing text pages. Cheap but cannot honestly separate upcoming/past events or administer schedules; not a sufficient implementation of the owner's request.
3. **Full booking expansion now.** Include availability, capacity holds, traveler records, shared checkout, cancellation/refunds and booking account area. Valuable but explicitly changes the approved reservation exclusion and materially broadens this slice; requires owner scope approval and a separate technical design. Do not fake a booking button or infer this authorization from a sitemap.

Recommended public scope: `/fa/tours` plus existing detail URLs; nature tours, domestic tours, international tours, festivals & events; upcoming first, completed separately below; active and cancelled statuses shown distinctly. Exact start/end instants and time zones drive time classification; publication date never substitutes for travel date. Undated legacy offers remain readable and explicitly unscheduled, never silently classified as future. Dedicated header dropdown, home section and footer link follow the current Traveli identity. Preserve the existing homepage order and keep Stays directly before Jeweli by placing the new Tours section before Stays.

Recommended detail scope: itinerary/description, destination, schedule, organizer and contact information, conditions, published Experience connections and authentic media when supplied. No invented trips, prices, departure dates, capacity or ratings. Main CTA is schedule/details or contact until booking scope is explicitly changed. Provide a dedicated admin entry, validation, immutable published snapshots, concurrency protection, empty/error states, metadata/sitemap, accessibility, tests and visual QA in the same slice.

Collections remains a real Jeweli capability: a curated grouping that can contain multiple products, not a sixth product category that forces a necklace out of Necklaces. Its detailed page design can follow the tour slice using the owner's page-by-page descriptions; preserve the five product categories and add Collections alongside them.

## Decisions / handoff

- Approve or amend the recommended tour/event discovery + CMS scope above before its architectural specification and implementation plan are finalized.
- If direct paid bookings are desired in this slice, explicitly supersede the Release 1 reservation exclusion. No such superseding approval is recorded here.
- For Collections, the owner's instruction establishes that the feature must exist; curated many-to-many semantics above are a recommendation, not an approved database design.
- No additional category hierarchy, refund policy, event capacity rule or commercial promise is treated as owner-approved.

## Change log

- 2026-10-19 delivery update: GAP-20261019-01 and GAP-20261019-11 are implemented for the approved initial no-paid-booking scope. Evidence, review fixes and one deferred Minor are in `docs/implementation/tours-events-v0.1.0.md`. Other gaps remain open; this does not finalize the comprehensive project audit or claim production readiness.

- v0.1.0 / 2026-10-19: initial local sitemap/source comparison, latest owner amendments identified, tour route partial implementation distinguished from missing route, material gaps and next-slice recommendation recorded. No implementation completion claimed.
