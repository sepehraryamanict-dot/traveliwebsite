# TRAVELI — مقاصد سفر و نقشه / Design v0.1.1

Date: 2026-10-20 (Asia/Tehran).
Status: **Owner approved design and subsequent implementation on 2026-10-20. Implementation available in the isolated local worktree; final independent review incomplete, browser verification unperformed; NOT Frozen.**

Change Log v0.1.1 — 2026-10-20: corrected historical approval/execution status only; no new product or architecture decision is represented as owner-approved. Implementation evidence and remaining gates are recorded in `docs/implementation/2026-10-20-destinations-map-v0.1.0.md`.

## 1. Intent and decisions actually received

The owner wants a destination discovery journey for Iran **and the world**, useful for international tours as well as domestic travel. Visitors search by province/region and city, choose a city, and discover its published stays, souvenirs and travel diaries. The same destination catalog is navigable through an interactive map and content sections.

Explicitly confirmed in conversation:

- Header trigger is «مقاصد سفر», immediately to the right of Gallery in the left-side navigation group.
- Dropdown offers 3–5 destinations and useful discovery links.
- Dedicated discovery page has separate popular, pristine/nature-travel, historical, natural and photography-location sections.
- Both Iran and international destinations are supported from the first implementation, not an Iran-only schema.
- Interactive map is inside the website and synchronized with results; an external directions link is supplementary, not the map implementation.
- **No separate new destinations section on Home.** Add one destination/map card to the existing editorial section immediately below the hero. Code currently renders two editorial cards; the intended result is three cards in that same section, preserving both existing cards.

The specific engineering choices below are recommendations submitted with this written design. They are not represented as historical approved DEC entries. Written-spec review precedes the implementation plan and code.

## 2. Current-source evidence and limits

Inspection baseline: linked worktree `code-worktrees/souvenir-shop`, branch `codex/home-navigation-redesign`, HEAD `088d710`, plus preserved uncommitted work from prior deliveries.

- `src/components/home/traveli-home.tsx`: Home editorial `stories` has at most two cards; all independent shop sections must remain intact.
- `src/components/navigation/public-navigation.tsx`: unique desktop/mobile Gallery and Contact disclosures and shared control sizing already exist. Current home-left order Gallery → Contact → Membership.
- `src/modules/accommodations/domain/validation.ts` and `infrastructure/published.ts`: destination slug/name and optional country/province/city/coordinates exist; public stays resolve immutable published snapshots.
- `src/modules/products/domain/types.ts`, `souvenirs.ts`: souvenirs carry a destination slug/name and have existing destination-filter URLs. Normalized `OriginProvince`/`OriginCity` work is partly present but its product/public integration remains unfinished.
- `src/modules/narrative/domain/types.ts`: no structured city relationship currently exists for Journey/Experience.
- `src/modules/tours/domain/types.ts`: tour destination is editorial text, not a canonical city reference.
- No destination master domain, destination CMS or interactive map library is currently implemented.
- Existing accommodation design intentionally deferred a governed Destination entity; this new scope introduces it explicitly, rather than pretending earlier text fields were foreign keys.

This is not a rerun of the project-wide DOCX audit. No original Source DOCX, owner database, original checkout or unrelated dirty file is modified by preparing this design.

## 3. Public journeys and routes

Recommended routes:

- `/fa/destinations`: discovery, filters, sections and integrated map.
- `/fa/destinations?view=map`: same underlying discovery results in map-first presentation; not a separate catalog.
- `/fa/destinations/[slug]`: a published city or attraction detail.
- Canonical city destinations are editorial pages, not fabricated pages for every geographical registry row. Unknown/unpublished/archived slugs return a controlled 404.

Home: add «مقاصد سفر و نقشه» as the third editorial card linking to `/fa/destinations`. Use Traveli palette and card style, with explicitly temporary/conceptual imagery if no authorized photo exists. Desktop three equal readable columns; tablet wraps and mobile stacks. Existing news/travel cards remain, including when fewer than two published stories exist: fill missing editorial slots with the current truthful discovery fallbacks, never duplicate a story or claim an unpublished news item.

Header home-left logical order (right to left): **مقاصد سفر | گالری | ارتباط | عضویت**. Maintain the centered logo, right-side navigation, icon utilities, unframed triggers and glass disclosure panels. Reuse typography/spacing tokens. If the group cannot fit, wrap utilities into a controlled second row or use the existing mobile menu; do not compress text into unreadability or overlap the crest. Verify fractional and integer breakpoints.

Destination disclosure: 3–5 eligible published featured/popular destination links; then «همه مقاصد», «کشف روی نقشه», «جست‌وجوی شهر و استان» (search anchor), and «مناسب این فصل» (real filter). With fewer published destinations show only real entries, not dummy cities. Desktop/mobile disclosure IDs must be unique; Escape restores focus, navigation/outside click closes it, and touch does not depend on hover.

## 4. Discovery interface and content sections

Use the main Traveli visual identity and Vazirmatn. A destination hero contains title, a city/province search entry and map action. It is not an independent storefront identity.

Sections, each with its own heading, short explanation, bounded cards and working show-all/filter action:

1. «مقاصد پربازدید»: only entries with documented popularity evidence or real governed analytics. If that evidence is absent, display the honest fallback title «مقاصد پیشنهادی»; no invented view counts or national tourism rankings.
2. «مقاصد بکر طبیعت‌گردی»: curated nature-travel destinations, with access/environment notes and exact-location release controls.
3. «جاذبه‌های تاریخی».
4. «جاذبه‌های طبیعی».
5. «لوکیشن‌های عکاسی»: public access, best-light notes and safety/access cautions where documented; no trespass/access guarantee.
6. Proposed expert addition: «مناسب این فصل», based on sourced best-month metadata, not a live weather promise.
7. Proposed expert addition: «سفرهای کوتاه و آخرهفته», based on editorial duration suitability, not unstated visitor origin or calculated proximity.
8. Proposed expert addition: «پیشنهاد تراولی», an audited editorial pick, not an AI-generated rating or an unapproved personal endorsement by Eli.

Tags may overlap; one attraction can be historical and photographic. Do not duplicate its identity. Empty sections remain honest and compact, not populated with fictitious destinations.

Search and result state:

- GET filters: `q`, canonical `country`, `region`, `city`, `category`, `season`, `page`, `view`. Published results only; explicit incompatible/repeated/invalid filters produce recovery UI rather than an unfiltered fallback.
- Persian normalization handles Arabic/Persian ی and ک, spacing/half-spaces and case-insensitive English aliases. Display original editorial spelling; normalization never merges identities by name.
- City suggestions show **city + region if present + country**, so identical names remain distinguishable. Region options depend on country; city options depend on region/country. Some countries have no applicable province: region is optional, not fabricated.
- Directory results paginate at 12. Map uses the same query, with a visible bounded maximum of 200 eligible markers and a refine-search message if truncated. Pan/zoom does not silently alter server filters; a deliberate search-this-area action may apply a validated bounding box.
- City selection opens that city's detail page and related published content, not only a generic search-results screen.

## 5. City and attraction details

City detail: country/region/city breadcrumb, sourced introduction and authorized/conceptual cover, map centered on the published city location, attractions grouped by category, documented season/access notes, then separate **اقامتگاه‌ها، سوغات، سفرنامه‌ها** recommendations. Also show published tours associated with that city when available—important for international itineraries.

All related cards use canonical current public URLs/titles and currently published eligibility. A target archived after destination publication disappears from suggestions. No draft body, contact, price, geographic label, private media or obsolete slug is exposed through a stale relationship. Unavailable database is distinct from genuinely empty related content.

Attraction detail: its own identity, coordinates or explicitly approximate area, category tags, source/checked date, rights metadata, documented public access notes, associated city links and useful related public content. A gateway/nearby city relationship must be labeled «نزدیک ...» rather than falsely asserting the attraction is inside city boundaries.

External directions: generate an allowlisted HTTPS Maps URL from released validated coordinates, with `api=1` and destination; do not accept arbitrary editor-provided executable URLs. Open only after a click, using safe new-window handling. No origin/user location is requested automatically. If exact coordinates are withheld, do not leak them through directions URLs or page JSON.

## 6. Governed geography and destination model

Logical entities (physical migration details belong in the subsequent implementation plan):

- **TravelPlace**: immutable id; kind COUNTRY / REGION / CITY; parent id; country ancestry; canonical names, aliases, source and version/audit. Country has no parent; region belongs to a country; city belongs to a region or directly to country. Enforce valid depth, no cycles, matching country ancestry and immutable identity after use. Names alone are never keys. A safe globally unique slug/identifier prevents cross-country collisions.
- **Destination**: immutable id, kind CITY / ATTRACTION, editorial draft/version/state, creator/timestamps and published revision pointer/slug/time. A city page references one CITY TravelPlace; at most one canonical live city page per place. An attraction has a primary geographical placement (city or region) and optional explicit nearby/gateway associations. Publication snapshots contain the validated public geography labels/ids they use.
- **DestinationRevision**: immutable validated definition snapshot, revision number, author/state/time. Composite ownership constraint ensures a destination cannot publish another destination's revision.
- Definition includes title/slug/introduction/body, geography, categories, coordinate pair and coordinate-release mode, information sources and checked date, rights-evidenced media, optional season/duration/access/safety notes, editorial featured order and popularity evidence when that claim is used. Publication requires sufficient sourced geography and content; blank optional facts remain absent.
- Coordinate release modes EXACT / APPROXIMATE / HIDDEN. APPROXIMATE stores a separately approved public location; it is not computed in a reversible client-side transformation of the precise point. HIDDEN never reaches public HTML, API, map payload or directions.

**Existing geography compatibility:** do not create silent competing city identities. Keep legacy OriginProvince/OriginCity ids and product fields intact. Introduce explicit audited bindings from each approved legacy row to the corresponding TravelPlace, with parent/type/country validation and uniqueness constraints. Never assign Iran automatically merely because a legacy name is Persian. Destination/geography UI manages these bindings. Duplicate/ambiguous old rows require an explicit operator resolution; no fuzzy automatic migration. Existing souvenir registry consumers continue working until their approved integration is complete.

Reference/connection design:

- Add optional canonical city/place ids to the validated definition snapshots and editor controls of Accommodation, Souvenir and Journey/Experience; add them to tours for multi-city itineraries. Source entities may link to multiple cities. Validate existence/type on save and publication; retain backward parsing of old snapshots where the field is absent.
- Read relationships only from each source's own **published snapshot**, with indexed published-location projections/join rows replaced transactionally at source publication/archive. Draft editing must not change these public joins. Projection writes include a revision identity so stale writes cannot override a newer publication.
- A city page queries those published-location joins and resolves targets through their established public readers. This enables automatic recommendations once an editor assigns the canonical city, without re-editing each destination page when a new associated stay/story is published.
- Legacy destination text/slug stays visible and old filter URLs continue functioning. Offer migration **suggestions** in admin, but an operator must explicitly approve mappings and republish affected records before new associations are publicly effective. No mass rewrite of previously approved Source or live snapshots.

## 7. Editorial workflow and administration

Admin/Super Admin only, using existing trusted session guards and service-side active-user/role checks. No new privilege or owner impersonation. Routes `/fa/admin/destinations` and editor/detail/authorized-preview follow established CMS conventions.

Deliver geography identities/bindings, destination create/edit/category assignment, media/source/coordinate visibility controls, featured ordering, publication workflow, public preview and resource-city associations **within this implementation**, not decorative forms deferred after launch.

Reuse Draft → Internal Review → Approved → Published → Archived, expected-version concurrency, transactional revisions/publication projections and audit events. Preview is authenticated/noindex and private; it does not grant public media access. Publication refreshes discovery, map payload, relevant city detail, header layout trees, sitemap and affected related sections. Archive withdraws public detail/list/map/header/sitemap and source-link projections without deleting history.

Popularity is not a fabricated counter: the first implementation offers evidence-backed editorial classification and ordering. A public view-tracking subsystem, cookies, automated national ranking or external analytics account is **not silently authorized** by selecting an interactive map. Without approved reliable evidence the UI uses the explicit recommended-destinations fallback. No private or unpublished statistical source is exposed in public detail.

## 8. Map engineering proposal and external services

Recommended first implementation: **Leaflet 1.9.4**, direct client integration (no React-Leaflet dependency required). The consulted official reference documents that version and also identifies the separate 2.0 alpha reference. Pin the selected production-stable package and compatible typings after lockfile/preflight checks; do not install an alpha by accident. No package is installed by this document.

- Browser-only lazy initialization, meaningful loading state, map cleanup on navigation, container ResizeObserver / invalidateSize handling, bounded marker updates and `fitBounds` for changed search result sets. Isolate map styles in a map container so tile/image CSS is not affected by global editorial photo styles.
- Marker click selects and scrolls/focuses the corresponding card without an unsolicited route change; card selection highlights its marker. A separate detail link opens the destination. All journeys have a keyboard/list alternative; map is not the only means to discover a place.
- Build popup content with safe text nodes or React rendering, never raw untrusted HTML. No editor-supplied script/style/iframe, arbitrary tile hostname or server URL fetch.
- Persist user-visible filters in URL. Tile failure or blocked network shows a readable map-unavailable state while server-rendered search, cards and links still work. Failure is not disguised as a working static map.
- Tile provider is deployment configuration with an HTTPS allowlist, visible attribution, min/max zoom and appropriate referrer/cache behavior. Public low-volume local preview may use standard OpenStreetMap tiles under its usage policy; no bulk download, offline/prefetch feature or cache bypass. Standard OSM service has no availability guarantee, so production requires an explicit provider/policy/capacity review; no paid account, token purchase or SLA is implied.
- No third-party city autocomplete/geocoding call for every keystroke: search our governed registry. No automatic browser geolocation, route history collection, visitor-coordinate storage or hidden external lookup. Disclose map-provider requests in privacy information; user search text/cookies/auth data are not forwarded in tile URLs. Use origin-only cross-origin referrers rather than suppressing required identification.
- External Google Maps URL is an optional directions link only; its documented URL mechanism does not require a Google API key. This does not imply a Google embedded map or paid API integration.

Official references consulted on 2026-10-20:

- [Leaflet API reference](https://leafletjs.com/reference.html), especially map state/lifecycle and popup content handling.
- [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/), attribution, request/cache constraints and provider availability limits.
- [Google Maps URL guide](https://developers.google.com/maps/documentation/urls/get-started), URL construction for user-initiated directions.

The references inform a proposed design; no browser rendering, package compatibility or network availability is claimed tested here.

## 9. Content, integrity, SEO and delivery boundaries

- Provide initial local-preview examples covering Iran and at least one international country, with source provenance, clearly identified fixture status and licensed/conceptual media. Do not claim those examples are owner-published live content, verified travel advisories or actual popular-view rankings.
- Real published content requires editorial review and publication. Metadata may be empty initially; never fabricate hotels, suppliers, journeys, safety guarantees, opening hours, ratings or links just to fill sections.
- Add published destination/city routes to existing sitemap/search only with valid public snapshots. Canonical base/detail routes; noindex filtered, map-query, admin, preview and invalid states. Do not expose sensitive coordinates through structured data or image metadata.
- Additive migrations only: backup/restore and populated-data preflight, preserve existing published commerce and content, no destructive field removal or id rewrite. Complete unfinished origin work only where required for this domain, without falsely marking the separate ratings plan complete.
- Existing membership, cart, checkout, store identities and gallery entitlements remain unchanged. No reservation/payment/routing engine is added under this feature.
- Browser automation was previously denied in this task; do not bypass it. Author automated UI checks and report the limit honestly until an authorized execution path is available.

## 10. Acceptance gates for the implementation plan

1. Main header has the approved left-group order and one visible accessible destination control at each breakpoint; 3–5 entries are real eligible records, fewer if content is lacking. Desktop/mobile ids are unique; no logo/utility overlap.
2. Home editorial remains a single section with exactly three cards and one working destination entry. No duplicate new destination section is added.
3. Iran/world identities support optional regions and same-named cities, with Persian/English aliases and incompatible-filter validation.
4. Published sections, city details, attraction details and map share one query contract. Missing or invalid coordinates never produce a fabricated marker.
5. Card/marker synchronization, loading/network failure, list-only fallback, keyboard/focus and mobile layout are checked separately from simple HTTP success.
6. City recommendations include only correctly associated currently published stays, souvenirs and journeys; tours appear when associated. Multiple-city itineraries work. Draft edits, archive/republish and revoked/private media cannot leak through joins or cached payloads.
7. Admin authorization, source/coordinate validation, optimistic concurrency, publication revisions/joins, legacy binding validation and audit are covered by real-DB tests.
8. Old source snapshots and existing destination-filter URLs continue working. No automatic geography guess or unapproved historical rewrite occurs.
9. SQL/query bounds, pagination, marker cap, safe popup text, URL allowlists and hidden-coordinate non-disclosure are tested. Performance measurements use a representative fixture set, not an unsupported readiness percentage.
10. Run full unit/integration suites, Typecheck, Lint, Build and applicable restore/migration checks. Independently review the completed feature; disclose visual/live-provider checks not executed. No original-checkout merge, production deployment or Frozen status without the relevant request/approval.

## 11. Next approval and change log

Owner approved this written specification in the following conversation turn («تید است»). That approval permits preparing the implementation plan, **not** treating an unwritten plan as already approved. No application code, database schema or dependencies change in this design/planning step.

- v0.1.0 / 2026-10-20: recorded confirmed Iran/world scope, interactive-map method, header placement and three-card Home rule; documented proposed canonical geography, governed connections, public/admin journeys, provider constraints and evidence-based acceptance gates.
- Approval note / 2026-10-20: owner approved the written specification; next deliverable is its implementation plan.
