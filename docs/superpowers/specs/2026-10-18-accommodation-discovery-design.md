# Accommodation discovery and editorial management

Date: 2026-10-18  
Status: approved by product owner in chat on 2026-10-18; implementation plan also approved.
Approved scope: discovery and informational listings with internal management, without direct booking.  
Source: C:/sepehr/Т Я Λ V 'Σ L i/DOCS/صفحه اقامتگاه‌ها.docx, TRV-PRD-ACC-001 v0.1.0.

## 1. Outcome and boundaries

Visitors discover published accommodation records, filter them, inspect full details and read truthful policies. Admins create, review, publish and archive records. The header offers a dedicated accommodation disclosure, and the homepage adds an accommodation section immediately before Jeweli.

The feature follows the existing modular monolith, Persian /fa routing, server-rendered public pages, server-authorized internal CMS and snapshot-based publication. Existing storefronts, membership entitlements and commerce remain unchanged.

No booking, availability calendar, payment, supplier referral, user review submission or recommendation badge is introduced. These are not silently postponed implementation tasks: the owner explicitly selected an informational directory, and commercial booking decisions remain open. No external provider is needed for discovery.

## 2. Evidence and architectural choice

Reviewed code: prisma/schema.prisma; src/modules/products/{domain/types.ts,application/service.ts,infrastructure/published.ts,media.ts}; src/modules/content/domain/workflow.ts; src/lib/auth/guards.ts; public navigation/home; SEO route policy/sitemap; current Build Brief.

No accommodation model or accommodation route was found in these scoped code locations. Existing Product is coupled to SKU, storefront, inventory/cart and physical pricing; it must not be reused as a hotel. Existing publication workflow, role guards, audit conventions and MediaAsset metadata are reusable concepts, not permission to expose product/protected-gallery media.

Selected proposal: separate src/modules/accommodations domain/application/infrastructure module and additive Accommodation / AccommodationRevision tables. This keeps the directory independent of commerce while matching the existing CMS publication pattern. A static-only mock page would not meet the approved management scope; a booking subsystem would exceed it.

This is a targeted implementation design, not a claim that the four historical architecture documents have been exhaustively re-audited or that all draft proposals are approved requirements.

## 3. Routes and navigation

- /fa/stays: public SSR discovery; canonical base path. GET search/filter queries are noindex with base canonical.
- /fa/stays/[slug]: published detail only; unknown, unpublished or archived-only records return 404.
- /fa/admin/stays and /fa/admin/stays/[id]: authenticated management, noindex.
- /api/stays/[id]/media/[mediaId]: allowlisted public media only through the published snapshot. No arbitrary storage-key or remote-URL reads.
- Header disclosure: all accommodations plus hotel, boutique-hotel, eco-lodge, villa and camp links using validated type query values.
- Homepage order: equipment, souvenirs, gallery, accommodations, Jeweli. Existing white/cyan/pink Traveli styling remains.
- Add footer discovery link and admin dashboard entry. Sitemap includes base and published details only.

## 4. Data and publication

Accommodation owns immutable id, mutable editorial draft, version, workflow state, author/timestamps, publishedSlug, publishedAt and publishedRevisionId. Slug uniqueness is enforced for the public namespace. Revision owns an immutable validated definition snapshot, actor and creation time; the published pointer must reference that record's own revision.

Definition fields:

- Required for publication: Persian name, slug, type (HOTEL/BOUTIQUE_HOTEL/ECO_LODGE/VILLA/CAMP), introduction, destination name and slug, information-source description and checked date.
- Optional verified information: country/province/city/address, paired valid latitude/longitude, amenities from a controlled allowlist, capacity, rooms/units descriptions, check-in/check-out, cancellation/payment/child/pet/accessibility policies, authorized public contact.
- Media: ordered MediaAsset identifiers, alt text, source kind (Traveli/supplier/other), source attribution and rights evidence. Publication rejects private media and missing rights metadata. Empty image sets render an honest no-image state, not fabricated property photography.
- Related existing Journey/Experience/content references: resolve and display only actually published target records; reject invalid references and do not create a new Destination master table or fictional destination page.
- Optional official grade: stars plus issuing source, verification date and evidence. Grade absent means omitted, not zero stars.

Use destination name/slug as an editorial value object, consistent with existing provenance fields, until a governed Destination domain exists. This is not represented as a relational Destination entity.

Price, availability, user-rating aggregate and Traveli recommendation fields are not added in this informational slice. Therefore no price filters, vacancy claim, rating sort, star-shaped user-score substitute or endorsement badge is rendered. Adding sourced prices later requires a separate definition of validity/currency/expiry; existing commerce values must not be reused as nightly rates.

Workflow reuses Draft → Internal Review → Approved → Published → Archived with existing Admin/Super Admin policy, server-side validation and expectedVersion concurrency checks. Publication and archival are transactional with audit events. Editing a published record creates a draft revision without changing the last public snapshot. Archiving withdraws public detail/media/list/sitemap exposure. No destructive source deletion or automatic production seed publication.

## 5. Discovery and detail interface

Discovery uses the main Traveli identity, Vazirmatn headings, a full-width conceptual accommodation photo hero with text/actions over it and a visible temporary/conceptual-image caption. Hero actions point to the real catalog and selection guide.

Search covers published name/introduction/destination. GET filters cover type, destination, minimum guest capacity and controlled amenities; sort supports latest publication and name only. Query validation is bounded (length, allowed enums, positive capacity, capped page size, known sort). Unknown/duplicate malformed values produce a recoverable invalid-filter state and clear action, never a server exception. Search/filter state is encoded in URLs and works with empty data. Server pagination prevents loading all records.

Cards show only existing published facts and link to actual detail pages. Detail displays sourced description, destination, approved image gallery, facilities, room/unit/capacity facts and explicit policies where known. Missing optional facts are clearly unspecified, not guessed. No fake reviews or property inventory are seeded publicly.

No-results, no-published-records, loading and recoverable error states are distinct. A new empty installation displays an honest empty collection while all navigation/search controls function. Test-only fixtures are isolated and visibly marked in non-production when used for manual demonstration.

No reservation CTA is present. A concise note explains that this page introduces accommodations and does not accept bookings. A general contact link must not be labeled as a booking confirmation or availability guarantee.

## 6. Media and security

Reuse the existing provider-port pattern and MediaAsset metadata, not the product-only local key mapper. Add an accommodation-scoped media adapter/options path supporting already provisioned public assets. Publication validates media scope/visibility/rights; public handlers resolve through the published snapshot and use fixed MIME/header policy.

Do not claim a new upload system if the current CMS only offers provisioned media. Initial management selects provisioned, attributed assets; upload/vendor/CDN integration is outside this feature. A ready local adapter must support the directory without vendor credentials.

All mutations require server-side Admin/Super Admin authorization and same-origin action protections used elsewhere. Unauthenticated and unauthorized paths fail closed. Validate input at action and domain boundaries, escape plain text on output, never accept raw HTML or arbitrary iframe/map embeds. Coordinates are optional values, not a promise of a functioning map. No new personal guest data is collected.

Audit creation/edit/workflow events without logging credentials or private source evidence indiscriminately. Public projections omit internal notes, unpublished revisions and private contact/evidence fields.

## 7. Acceptance and evidence

ACC-01: /fa/stays and published detail SSR return canonical metadata; draft/unknown details are 404; filter queries noindex.

ACC-02: all five types, q/destination/capacity/amenity filters, sorting and pagination work against deterministic integration fixtures; malformed queries recover safely.

ACC-03: empty production-shaped database shows no fabricated properties, rates, scores or booking availability.

ACC-04: admin create/edit/review/approve/publish/archive persists; role denial, invalid input and stale-version conflicts are tested. Draft edits do not leak publicly; archive withdraws public data/media.

ACC-05: media read rejects unlinked/private/foreign-scope identifiers; valid published media succeeds. No protected gallery leakage.

ACC-06: all defined optional detail facts are rendered only when supplied; official grade requires source evidence. Real related-content links are validated.

ACC-07: header dropdown/category routes, homepage order and footer link work in desktop/mobile; keyboard focus, Escape and visible labels are checked. Temporary hero is never a listing photo.

ACC-08: metadata/sitemap and structured data reflect actual published records, without fake offers/reviews. Full unit, integration, typecheck, lint and build checks plus browser smoke evidence are recorded. Existing commerce/membership regressions remain green.

Source mapping: sections 3–5 cover discovery/details, section 6 covers source/grade integrity, section 7 booking limitation, section 8 proposed data and sections 10–11 acceptance. Keep the source DOCX unchanged; record implementation coverage/findings/open decisions in a versioned implementation log instead.

## 8. Open decisions outside the approved slice

Owner clarification (2026-10-18): direct booking must be implemented in a future phase. The informational directory is approved for implementation now; booking is a required roadmap capability, not cancelled or considered complete.

Reservation provider/internal booking model, dates/inventory/payment/refund rules, supplier contracts, recommendation/experience badges, reviews moderation/calculation and pricing validity remain open. None blocks the approved informational directory and none will be implemented by assumption.

## 9. Review and next handoff

Self-review: no placeholder UI destinations, invented inventory, unsupported booking promises or unresolved technical choices inside this proposal. This design introduces two editorial tables and a media adapter but no new external service.

After owner approval of this written design, prepare an implementation plan with exact migrations/files/tests and execute the complete directory slice. Approval of this document is distinct from the earlier scope approval.
