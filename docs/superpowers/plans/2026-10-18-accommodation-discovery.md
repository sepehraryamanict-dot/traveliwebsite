# Accommodation Discovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for native execution, or superpowers:subagent-driven-development if the owner selects delegated execution. Steps use checkbox syntax for tracking.

**Goal:** Ship a persistent, managed accommodation directory with discovery/detail pages, a dedicated header menu and a homepage section before Jeweli.

**Architecture:** Add an independent accommodations module to the existing modular monolith. Immutable publication snapshots, transactional audit events and optimistic concurrency protect the public directory from draft edits. Booking is a future required capability, not part of this informational implementation.

**Tech Stack:** Existing Next.js 16.3.8, React, TypeScript, Prisma/PostgreSQL, Zod and Vitest; no additional runtime dependency.

**Spec:** `docs/superpowers/specs/2026-10-18-accommodation-discovery-design.md`, approved by owner on 2026-10-18 in chat, with future direct booking explicitly required.

## Global Constraints

- Public routes: `/fa/stays`, `/fa/stays/[slug]`; management: `/fa/admin/stays`, `/fa/admin/stays/[id]`.
- Types: HOTEL, BOUTIQUE_HOTEL, ECO_LODGE, VILLA, CAMP.
- No fabricated properties, prices, vacancies, reviews, official grades or reservation confirmation.
- Preserve the original DOCX, existing identifiers, dirty UI work, storefront commerce and membership behavior.
- Reuse the existing isolated `code-worktrees/souvenir-shop` checkout; no merge, push, external deployment or owner-database reset.
- Main Traveli palette and Vazirmatn headings; full-width conceptual hero with overlay text/actions and visible image disclosure.
- Homepage section order: equipment, souvenirs, gallery, accommodations, Jeweli.
- Admin/Super Admin authorization on every mutation; public output excludes private evidence and drafts.
- Direct booking remains a required future phase requiring separate inventory, supplier, pricing, payment and cancellation decisions. Do not introduce a fake booking CTA now.

## Review Focus

1. Editing a published record must not change public search, sorting, filters, details or media until republished (Tasks 1–2).
2. Duplicate or malformed query values, extreme page numbers and Unicode search must recover without exceptions or unbounded database work (Tasks 1–3).
3. A public asset from another module, revoked/private media or archived property must never become accessible through the stays media route (Tasks 1–2).
4. Related content can be archived after a stay is published; public related links must disappear rather than point to unpublished content (Tasks 2–3).
5. The extra header disclosure must not overlap the centered home logo or trap keyboard/mobile focus (Task 3).

## File map and shared interfaces

- `src/modules/accommodations/domain/{types,validation}.ts`: definition, controlled amenities, public query and publication validation.
- `src/modules/accommodations/application/{repository,service,form-state}.ts`: authorized editorial operations, revision contract, bounded form conversion and errors.
- `src/modules/accommodations/infrastructure/{repository,published,index}.ts`: Prisma persistence, published projections and cache invalidation.
- `src/modules/accommodations/media.ts`: allowlisted local accommodation media provider.
- `src/components/accommodations/{stay-directory,stay-detail,stay-form}.tsx`: public display and management form, separated from storage.
- Public/admin route files, a published-media handler, scoped stylesheet, navigation, home, dashboard and sitemap integration.
- Tests colocated for domain/components/actions; transactional tests in `tests/integration/accommodations.test.ts`.

### Task 1: Domain and publication-safe persistence

**Files:** Create domain types/validation, application repository/service and infrastructure repository listed above; modify `prisma/schema.prisma`; add `prisma/migrations/202610180001_accommodation_directory/migration.sql`; test `src/modules/accommodations/domain/validation.test.ts` and `tests/integration/accommodations.test.ts`.

**Interfaces:** Produce `AccommodationDefinition`, `AccommodationDocument`, `PublishedAccommodation`, `StayQuery`; `parseAccommodation(input: unknown): AccommodationDefinition`; `validatePublication(definition: AccommodationDefinition): void`; `parseStayQuery(input: Record<string,string|string[]|undefined>): StayQuery`; `AccommodationRepository.create(actorId,input)`, `get(id)`, `list()`, `mutate(actorId,id,expectedVersion,change)`; authorized `AccommodationService.create/get/list/edit/move` using the existing actor `{id,roles}` and ContentState.

- [x] Write failing validation tests: unknown type/amenity rejected; paired coordinates required; official stars without evidence rejected; incomplete source cannot publish; forbidden pricing/booking fields rejected. Draft permits incomplete publication facts, not malformed supplied values.
- [x] Add query cases: repeated scalar fields invalid, malformed destination invalid, negative/fractional capacity invalid, page bounded to 1–10000; valid Persian q retained; five types accepted; amenities bounded/deduplicated; page size fixed at 12; only `newest`/`name` sorting.
- [x] Run `npm test -- src/modules/accommodations/domain/validation.test.ts`; expected RED for missing domain implementation.
- [x] Implement typed strict schemas. Define explicit public projection excluding source evidence/rights proof. Required draft identity: title, slug, type; publication additionally requires introduction, destination name/slug, source description and checked date not in the future.
- [x] Write integration tests before repository code: create/review/approve/publish; draft edits leave public projection unchanged; stale version conflict; archive clears publication; duplicate public slug rejected; reader cannot mutate; revision from another accommodation cannot be assigned as published pointer; audit event is transactional.
- [x] Add two models and User relations. Accommodation stores draft JSON plus independent nullable published search projection (title, introduction, type, destination, capacity, amenities), published slug/date and composite-own revision pointer. Revision stores definition, version, state and author; unique `(accommodationId,version)` and `(accommodationId,id)`. Add public-query indexes. No Product/stock/cart/booking relation.
- [x] Generate Prisma client with `npm run db:generate`; run integration test against disposable setup with `TRAVELI_TEST_POSTGRES_BIN=C:/Users/weedo/AppData/Local/Temp/traveli-pg-native-18.4/bin`; confirm RED before repository implementation, then implement transaction/version/audit behavior and verify GREEN.
- [x] Run `npm test` and focused integration tests; expected all pass. Commit only new module, tests and migration/schema changes with `feat: add accommodation editorial domain and persistence`.

### Task 2: Managed authoring, referenced media and public queries

**Files:** Create application form-state, infrastructure published/index, media provider, stay-form; create `src/app/fa/admin/stays/page.tsx`, `src/app/fa/admin/stays/actions.ts`, `src/app/fa/admin/stays/[id]/page.tsx`, `src/app/api/stays/[id]/media/[mediaId]/route.ts`; extend integration tests and add `src/modules/accommodations/application/form-state.test.ts`, `src/app/fa/admin/stays/actions.test.ts`.

**Interfaces:** Consume Task 1 types/service. Produce `readPublishedStays(query: StayQuery): Promise<{items: PublishedAccommodation[];total:number;page:number;pageSize:12}>`, `readPublishedStay(slug:string): Promise<PublishedAccommodation|null>`, `publishedStayMedia(id:string,mediaId:string): Promise<{body:Uint8Array;mimeType:string}|null>`, `accommodationMediaOptions(): Promise<Array<{id:string;alt:string}>>`, `readStayForm(data:FormData): AccommodationDefinition`; actions return typed serializable form state and keep entered values on validation errors.

- [x] Add failing tests for private/foreign/unlinked media, missing rights evidence, revoked asset visibility and archive withdrawal; valid accommodation-scoped media succeeds. Assert response no-sniff and fixed safe content type; missing media returns 404 without storage-key disclosure.
- [x] Add failing tests that related Journey/Experience/content references must be published at publication time; later withdrawal removes public links. Check media and references in the publication transaction, not only when saving a draft.
- [x] Add failing query tests covering all five types, q, destination, capacity, multiple amenities, deterministic sorting/tie-breaking and pagination; use published projection exclusively. Invalid query returns a safe empty result without issuing an unrestricted listing query.
- [x] Implement bounded database queries and public projection; no load-all-then-paginate. Resolve related public links on each read; no fabricated destination route.
- [x] Add form/action tests for authenticated admin success, missing/unauthorized session, invalid/duplicate values, stale version and preservation of entered data. Run focused tests to observe RED before writing forms/actions.
- [x] Implement labeled form groups for identity, source, location, facilities, rooms/capacity, policies, public contact, attributed provisioned media, official grade and published related references. Show workflow/version and explicit publication errors. No new uploader or arbitrary remote image fetch.
- [x] Run `npm test` plus accommodations integration tests; expected GREEN. Commit only Task 2 files with `feat: add accommodation management and protected public projections`.

### Task 3: Discovery, detail, hero and navigation

**Files:** Create `src/app/fa/stays/page.tsx`, `[slug]/page.tsx`, `loading.tsx`, `error.tsx`, scoped `src/app/stays.css`, stay-directory/stay-detail components and their tests. Modify `src/components/navigation/{public-navigation,public-footer}.tsx`, `src/components/home/traveli-home.tsx`, `src/app/fa/admin/page.tsx`, `src/app/sitemap.ts` and existing relevant tests. Add conceptual `public/images/home/hero-stays.webp` with provenance in implementation log.

**Interfaces:** Consume Task 2 read APIs and Task 1 query parsing. Public pages await Next 16 params/searchParams; metadata uses existing `pageMetadata`. Hero anchors `#stays-catalog` and `#stays-guide`; homepage CTA `/fa/stays`; header links all plus each validated `?type=...`.

- [x] Add failing rendering tests: empty installation has honest empty state/no booking claim; invalid filters have reset action; cards link to actual published details; omitted capacity/grade/policies are not invented; sourced grade distinguished from user score; internal evidence absent from HTML.
- [x] Add failing navigation/home tests for dedicated stays disclosure with six working destinations and section order equipment → souvenirs → gallery → accommodations → Jeweli. Preserve existing header/home/store behavior.
- [x] Implement SSR catalog with labeled GET filters, result count, sort and pagination preserving filters; distinguish no records, no matches and invalid query. Detail resolves published slug only, uses 404 otherwise, renders only sourced optional facts and an informational/no-booking note.
- [x] Add responsive full-width hero with conceptual image caption and overlay actions, retaining main Traveli styling. Update desktop/tablet header spacing/breakpoint if needed without changing centered logo or glass-only dropdown pattern.
- [x] Add footer/admin entry, canonical base, filtered noindex, published-only sitemap and factual structured data without offers/reviews. Add tests for filtered metadata, archive sitemap exclusion and unknown detail 404.
- [x] Run `npm test`; expected GREEN. Commit new files independently. For already dirty home/header/footer/style files, stage only accommodation hunks or leave explicitly recorded uncommitted changes; never sweep unrelated approved UI work into a feature commit.

### Task 4: Runtime verification, final review and delivery record

**Files:** Add `docs/implementation/accommodations-v0.1.0.md`; update plan checkboxes and owner-approval status in spec without altering original DOCX. Evidence includes commands/results, source mapping, limitations and future direct-booking requirement.

**Interfaces:** Consumes Tasks 1–3 shipped routes and migration; produces verified local preview and implementation coverage report, not a production-readiness claim.

- [x] Run fresh `npm test`, `npm run test:integration`, `npm run typecheck`, `npm run lint`, `npm run build`; record actual totals/failures. Use disposable DB and build-only environment values; never migrate or seed owner data by inference.
- [x] Verify existing preview process ownership before any restart. Start/restart only this worktree's preview using `scripts/start-preview.ps1`; inspect logs and HTTP status. Retain preview for owner use.
- [x] Browser check desktop/mobile: header disclosure, keyboard Escape/focus, homepage order, full-width hero, filter URL/reset, empty state, unknown slug and admin authorization. Exercise create-to-publish-to-edit-to-archive using isolated test fixtures; do not publish fictional properties into owner data.
- [x] Use one fresh final reviewer per executing-plans skill, covering spec, feature diff and Review Focus. Fix important findings with RED→GREEN regressions; record any remaining limitations honestly.
- [x] Document source DOCX coverage, migration, preview link, actual checks and required future booking scope. No freeze, deployment, merge or booking-completion claim. Commit documentation and verified feature changes only; preserve unrelated work.

## Plan self-review and handoff

Spec sections 1–2 map to Task 1; sections 3/5 to Tasks 2–3; section 4 to Tasks 1–2; section 6 to Task 2; acceptance section 7 to Tasks 1–4; open decisions section 8 to the delivery log. Shared types and published-read names above are consistent across tasks. Each Review Focus has explicit tests in its owner task. No source document rewrite, external provider or commercial booking decision is required for this slice.

Owner approved native execution; implementation and independent final review completed. Evidence and adjustments are recorded in `docs/implementation/accommodations-v0.1.0.md`. Loading is a discovery-only Suspense component rather than the segment-level loading file, to preserve actual HTTP404 for missing details. Existing overlapping home/header changes are preserved locally and must be packaged before a future merge. No merge, push or production deployment authorized/performed.
