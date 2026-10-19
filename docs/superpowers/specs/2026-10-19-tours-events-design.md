# TRAVELI Tours & Events — implementation design v1.0.0

Date: 2026-10-19
Status: owner approved the written technical design for the initial website on 2026-10-19. Implementation plan/execution review remains pending. Not an implementation completion claim.

## 1. Intent and authority

Deliver a useful, manageable Tours & Events section, not an empty navigation link. Visitors discover upcoming travel programs, inspect real schedules and conditions, and contact the organizer. Editors manage the same content through the existing internal CMS. No direct reservation, payment, traveler collection or capacity hold is included.

Sources: current owner approval, `docs/implementation/sitemap-gap-assessment-2026-10-19.md`, shared reference conversation linked there, Build Brief v1.0, Decision Log v1.4 paragraph 35 and Master Blueprint v1.4 paragraph 478. The four categories follow the latest owner amendment, not the original sitemap. Reservations remain excluded by the approved current scope. Jeweli Collections and other audit gaps are separate work, not implied changes in this slice.

## 2. Chosen approach and boundaries

Extend canonical Content records of kind `tours` with validated structured metadata; do not introduce an independent competing editorial Tour entity. Existing IDs, slugs, `/fa/tours/[slug]` URLs and narrative references remain valid. Keep news and managed pages behavior unchanged. Preserve existing uncommitted UI work and use the current linked worktree; no merge, push or deployment is implicit.

Rejected alternatives: a UI-only page would not support real scheduling or management; paid booking would reverse an explicitly excluded scope and requires its own approved design.

New tour-specific domain, validation, query, form and presentation units belong under `src/modules/tours` and `src/components/tours`. Extend the existing content repository/service only at the shared persistence, publication and authorization boundaries. No new dependency or external vendor is required.

## 3. Structured data contract

Add nullable JSON fields through one additive migration: `Content.tourDraft`, `Content.publishedTour`, `ContentRevision.tourDefinition`. They hold a versioned definition validated before use. Null means an existing legacy text-only offer; it never means a scheduled trip with guessed facts. JSON definitions contain no secrets, traveler records or payment details.

Definition version 1:

- One category: `NATURE`, `DOMESTIC`, `INTERNATIONAL`, `FESTIVAL_EVENT`, with Persian labels تورهای طبیعت‌گردی، تورهای داخلی، تورهای خارجی، فستیوال و ایونتز.
- Destination name, organizer name, organizer contact information and participation conditions as plain text. Itinerary as plain text; title/body remain canonical Content fields rather than duplicated JSON fields.
- One or more related published Experience IDs on publication. Drafts may be incomplete. A selected Experience must itself have an eligible published Journey parent, matching the narrative reader's existing public boundary.
- Zero to 52 schedule entries, each with a stable local identifier, explicit start/end ISO instants including offset, validated IANA timezone, and status `SCHEDULED` or `CANCELLED`. Require end after start, unique schedule IDs and no duplicate exact start/end pairs. Zero schedules is allowed only as explicitly “زمان اجرا اعلام نشده”; never infer dates from publication time.
- Optional registered Content media reference uses existing eligibility and safe media delivery rules. No new remote image fetching or user-upload pipeline is included. If no safe relevant media is supplied, use an honest illustrative hero/fallback, never represent it as an actual tour photograph.
- Text is length-bounded, rejects NUL, and renders as escaped plain text. Definition is strict: unknown fields, malformed arrays, invalid dates/timezones and duplicated scalar form parameters are rejected. Validation errors preserve entered form values.

No prices, ratings, discounts, capacity availability, supplier verification badges or booking promises are invented. Monetary commerce remains out of scope; a supplied description must not turn into an executable checkout offer.

## 4. Publication, legacy records and security

Use the existing Draft → Internal Review → Approved → Published workflow and withdrawal behavior. Saving tour metadata is a version-checked edit of the same Content aggregate. A transaction writes the edit, immutable revision and audit evidence together; stale versions or invalid relationships must roll back all changes.

Publishing structured tours validates the full definition and reference eligibility inside the mutation transaction, then copies title/body and tour definition from that exact revision into public snapshots. All publication entry points, including generic CMS actions, enforce this rule. Archiving clears public title/body/revision and published tour metadata together. Draft editing never changes a live schedule or detail page. Preview is protected and noindex; a draft must not be publicly exposed through metadata, sitemap, media, related links or the homepage.

Existing published text-only tours remain readable with an “unscheduled legacy offer” label. They appear in a separate undated section and are excluded from dated counts and event schema. A null definition must not bypass validation for records newly created through the dedicated tour manager. The existing generic CMS must route new tour creation and structured tour editing to the dedicated editor, while permitting preservation/withdrawal of historical text-only offers. No automatic conversion, deletion or guessed categorization of legacy content.

Public Experience links are resolved again on read so withdrawn or ineligible content does not leak titles or links. Such withdrawal suppresses the related link, not unrelated public facts of the already published tour; no new automatic cascade archive policy is introduced.

All management reads/mutations enforce existing Admin/Super Admin authorization server-side. No guest side effects. Keep source/operational errors out of public responses. Database unavailability is an error state with retry guidance, never a false “no tours” result.

## 5. Discovery, classification and detail

`/fa/tours` becomes the dedicated index; four category URLs use `?category=nature|domestic|international|festival-event`. GET query accepts plain-text `q` of at most 200 characters, one category, and independent `upcomingPage`, `activePage`, `completedPage`, `undatedPage`, `cancelledPage` integers from 1 to 10000, defaulting to 1. Invalid/duplicate scalar parameters produce a recoverable invalid-filter state without running an unsafe query. Filtered or paginated pages are noindex with the unfiltered canonical.

Take one server `now` instant per request. Classify non-cancelled schedules as upcoming when start > now, active when start <= now < end, and completed when end <= now. Cancelled schedules are labelled separately and excluded from active/upcoming/completed counts. On multi-date tours a card shows its next eligible departure; a program with remaining future dates must not be misrepresented as wholly completed. Separate dated program sections in order: upcoming, active, completed, then undated and cancelled entries when present. Deduplicate a tour within each section and show the dates responsible for its placement. Upcoming entries sort by next start ascending; completed by latest end descending; stable ID tie-breakers prevent unstable pagination. Paginate each section at 12 entries with independent bounded page parameters so a long archive cannot hide the upcoming section; carry filters between pages.

Cards show category, title, destination and verified published schedule facts. Detail retains `/fa/tours/[slug]` and shows description/itinerary, schedule list with statuses and timezone, organizer/contact, participation conditions and eligible related Experiences. Missing optional facts are explicitly unrecorded. Main actions are “مشاهده برنامه‌ها” and “شرایط و ارتباط با برگزارکننده”, not “رزرو قطعی” or a payment button. Contact copy comes from the published organizer data; absent contact information directs visitors to the site's contact page without claiming a confirmed booking channel.

Missing or archived details return actual HTTP 404. Avoid a segment-level streaming boundary that converts them to HTTP 200; use local Suspense only where safe. Unknown categories and empty results have clear reset actions. Preserve the English coming-soon behavior.

## 6. UI and navigation

Use Traveli's existing Vazirmatn Persian headings, RTL layout, white/turquoise base and restrained pink highlights. Build a full-width responsive hero with readable overlay copy and primary actions. Temporary imagery must be clearly illustrative; no invented participant testimonials or stock-photo attribution claims. Do not change the independent Jeweli, travel-shop or souvenir page identities.

Add a dedicated “تور و رویداد” header dropdown containing all programs plus the four categories. Remove its redundant “پیشنهاد سفر” link from Discover while retaining journeys, experiences and news. Dropdown panels retain existing glass styling; trigger text stays unframed as previously approved. Check central logo alignment and both desktop and mobile menu fit after adding a group.

Add a complete homepage section before Stays: equipment → souvenirs → gallery → tours/events → stays → Jeweli. Stays remains immediately before Jeweli. Include clear category entry points and the actual next published programs when available; empty data gets an honest discovery invitation rather than fabricated cards. Add a footer entry and a dedicated admin dashboard/navigation entry.

## 7. Administration and shared integration

Use `/fa/admin/tours` and `/fa/admin/tours/[id]` for directory/editor, backed by Content IDs. Expose category, destination, organizer/contact, conditions, itinerary, related Experience selection and repeatable schedule fields. Show publication status, version, public link and current public snapshot versus draft state. Provide controlled validation, pending, saved, conflict and unauthorized states. Legacy offers are visible and can be enriched, reviewed and republished without URL changes.

Extend existing preview to render tour facts under the same authorization/expiry rules, or provide an authenticated admin-only preview of the saved definition; never introduce an unprotected preview path. Publication invalidates `/fa`, tour lists/details, relevant admin views and sitemap. Existing narrative links to tours and site search continue using canonical Content identity.

## 8. SEO, accessibility and acceptance

SSR public pages with canonical metadata. Published tours only in sitemap; drafts, withdrawn and invalid snapshots excluded. Use ItemList for discovery; only dated valid factual programs receive suitable Event/TouristTrip metadata. No Offer, ticket availability, rating or fake price schema. Invalid/legacy records receive plain WebPage metadata rather than fabricated events.

Keyboard-operable dropdowns, Escape/focus restoration, labelled form fields, visible focus, adequate overlay contrast, semantic sections and no horizontal overflow at 390, 768, 1280 and wide desktop. Reduced-motion behavior follows existing site conventions. No package or browser installation solely for this feature.

Acceptance requires all of the following evidence:

1. Unit RED→GREEN: category/query parsing, date/timezone validation, boundary instants, mixed future/completed/cancelled schedules, malformed data and safe legacy handling.
2. PostgreSQL integration: additive migration, atomic publication snapshot, draft isolation, stale version rejection, archive, denied non-admin mutations, rollback on invalid references and generic-editor bypass prevention.
3. UI/action tests: repeatable schedules, preserved input errors, authorization, category links, empty/error states, truthful CTAs and home section order.
4. Browser verification: create/edit/review/publish/withdraw through admin, filter discovery, inspect detail and preview, draft isolation, actual missing-detail 404, keyboard and responsive screenshots. QA records must be clearly test-only and withdrawn afterward.
5. Regression: lint, typecheck, full unit and integration suites, production build, existing content/narrative/product/accommodation behavior and saved verification log. No claim of a test that was not actually run; production launch remains a separate gate.

## 9. Change log and next gate

v1.0.0 / 2026-10-19: translates the approved feature scope into a concrete Content-based design; written design approved by the owner for the initial website. Original DOCX files remain unchanged.

After the owner reviews this written design, prepare the checkbox implementation plan with exact files, interfaces and tests, then obtain plan/execution approval before product code changes. Native implementation in this session is recommended because the content/publication/schema tasks share tight interfaces; no parallel delegation is required.
