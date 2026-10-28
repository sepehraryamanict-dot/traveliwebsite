# Tours & Events Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Deliver approved tour/event discovery, details and persistent management with real schedules, navigation and homepage integration, without booking payments.

**Architecture:** Extend existing canonical Content records and publication transactions with versioned tour JSON snapshots. Keep tour validation/classification, public presentation and admin forms in focused units; retain Content IDs, URLs and narrative references.

**Tech Stack:** Installed Next.js 16.3.8, React, strict TypeScript, Prisma 6.19.3/PostgreSQL, Zod, Vitest; no added dependencies.

**Spec:** `docs/superpowers/specs/2026-10-19-tours-events-design.md` (owner approved for the initial website, 2026-10-19).

**Execution:** Native implementation approved and executed. Final local gates: 359 unit tests, 92 PostgreSQL tests, lint, typecheck and production build passed. Evidence and qualified checklist substitutions: docs/implementation/tours-events-v0.1.0.md.

## Global Constraints

- No direct reservation, payment, traveler collection or capacity hold is included.
- Existing IDs, slugs, `/fa/tours/[slug]` URLs and narrative references remain valid.
- Keep news and managed pages behavior unchanged.
- Preserve existing uncommitted UI work and use the current linked worktree; no merge, push or deployment is implicit.
- No new dependency or external vendor is required.
- Original DOCX files remain unchanged.
- Use existing Admin/Super Admin authorization server-side, immutable revisions, audit and version-checked updates.
- Read applicable installed `node_modules/next/dist/docs/` guides before changing Next routes/actions/cache boundaries, as AGENTS.md requires.

## Review Focus

1. Offset/timezone anomalies and exact start/end boundaries must never turn completed/cancelled dates into bookable future departures (Task 1).
2. Generic CMS or concurrent mutations must not bypass structured validation or expose draft metadata (Task 2).
3. A withdrawn Experience or its Journey must disappear from public references without disclosing a draft title (Tasks 2–3).
4. Large or mixed archives must not hide future departures; duplicate/NUL/oversized queries must have recoverable states (Tasks 1 and 3).
5. Legacy offers, failed database reads and missing details must remain distinguishable; missing detail must return actual HTTP 404 (Tasks 3 and 5).

## File boundaries and shared interfaces

- `src/modules/tours/domain/{types,validation,discovery}.ts`: types, schema, schedule classification, pure filtering/pagination.
- `src/modules/tours/infrastructure/{references,published}.ts`: eligible Experience validation and snapshot-only reads.
- Existing `src/modules/content/application/service.ts` and `infrastructure/repository.ts`: canonical aggregate, shared transaction and publication enforcement.
- `src/modules/tours/application/form-state.ts`: labelled controlled form parsing/errors.
- `src/components/tours/{tour-directory,tour-detail,tour-form,tour-hero,home-tours}.tsx`: presentation only; no direct database reads except an explicitly server-side home component calling the reader.
- Public/admin route files assemble the services and components; shared navigation changes are targeted and preserve prior owner work.

### Task 1: Tour contract, safe schedules and additive schema

**Files:** Create domain files above and `validation.test.ts`, `discovery.test.ts`; modify `prisma/schema.prisma`; create `prisma/migrations/202610190001_tours_events/migration.sql`; create `tests/integration/tour-schema.test.ts`.

**Interfaces:** `TourCategory = 'NATURE'|'DOMESTIC'|'INTERNATIONAL'|'FESTIVAL_EVENT'`; `TourSchedule={id:string;startsAt:string;endsAt:string;timeZone:string;status:'SCHEDULED'|'CANCELLED'}`; `TourDefinition={schemaVersion:1;category?:TourCategory;destination?:string;organizer?:string;contact?:string;conditions?:string;itinerary?:string;experienceIds:string[];schedules:TourSchedule[]}`. `parseTourDraft(input:unknown):TourDefinition`; `parseTourPublication(input:unknown):TourDefinition` additionally requires category and at least one Experience; `parseTourQuery(input:Record<string,string|string[]|undefined>):TourQuery`; `classifySchedules(schedules:TourSchedule[],now:Date):Record<TourSection,TourSchedule[]>`. `TourSection='upcoming'|'active'|'completed'|'undated'|'cancelled'`. `TourQuery` contains invalid, q/category and the five page numbers from the spec.

- [x] Write tests asserting four categories; 52 schedules allowed/53 rejected; duplicate IDs/ranges, impossible dates, missing offsets, unknown timezones, end<=start and NUL rejected. Text limits: destination/organizer 180, contact 1000, conditions 5000, itinerary 20000, Experience IDs 120 each/max40 unique, schedule IDs 120. Missing draft category/Experiences allowed; publication requires both. Reject duplicate query scalars, q>200 and page outside 1..10000. Assert start==now is active and end==now completed, cancelled never active, UTC-offset equivalent dates compare identically.
- [x] Run `npm test -- src/modules/tours/domain`; confirm failures express missing contract, not broken test setup.
- [x] Implement interfaces and nullable `Content.tourDraft`, `Content.publishedTour`, `ContentRevision.tourDefinition` JSON fields; migration adds only these columns. Implement pure classification and query validation, stable ordering and independent 12-card section pagination; expose `buildTourSections(items:PublicTour[],query:TourQuery,now:Date):TourSectionPage[]`, each page containing section/items/total/page/pageCount and each card its matching schedules.
- [x] Run focused units; run `npm run db:generate` and `npm run test:integration -- tests/integration/tour-schema.test.ts`. Assert pre-existing legacy Content rows survive with null tour fields. Use isolated test clusters, not owner database resets; resolve Prisma DLL locks only by stopping the confirmed preview tree if necessary and restarting it later.
- [x] Commit only Task 1 files: `feat: define tour schedules and additive content snapshots`.

### Task 2: Canonical publication and legacy-safe enforcement

**Files:** Modify `src/modules/content/application/service.ts`, `src/modules/content/infrastructure/{repository,index,seed}.ts`; create `src/modules/tours/infrastructure/references.ts`, tests `tests/integration/tour-publication.test.ts` and `src/modules/tours/infrastructure/references.test.ts`; update affected existing content tests/fixtures without weakening their original assertions.

**Interfaces:** Add optional `tourDraft:TourDefinition` to tour create/edit inputs and draft documents only; public documents expose optional `tour:TourDefinition` from `publishedTour`, never the draft field. Extend `ContentRepository.mutate` with optional tourDraft and retain omitted draft metadata. `validateTourExperiences(client,ids:string[]):Promise<void>` throws on any unpublished/ineligible Experience; `readTourExperienceLinks(ids:string[]):Promise<{id:string;title:string;href:string}[]>` returns only currently eligible published links. Both use the same publication/parent eligibility as narrative readers and accept a transaction-capable client.

- [x] Write integration tests: new null-definition tour creation rejected; existing directly inserted null legacy offer remains readable; atomic title/body/tour publication; draft schedule edits do not change public snapshot; stale edits create no revision/audit; archive clears all published fields; non-admin denied; generic publication cannot bypass incomplete structured definition; invalid reference transaction rolls back; parent withdrawal hides public reference. Test two competing edits on one version yield one winner.
- [x] Run `npm run test:integration -- tests/integration/tour-publication.test.ts`; verify the new behavior fails before implementing.
- [x] Implement transaction-local validation, full revision snapshots and CAS mutations in the canonical repository. Require structured tour drafts for new service-created tours. Update development tour seed explicitly as a labelled unscheduled legacy fixture, not a fake structured itinerary. Preserve news/page behavior and existing workflow. Extend revalidation to admin tour routes and published tour paths; no circular module dependency.
- [x] Run focused integration tests plus `tests/integration/content.test.ts`, `managed-pages.test.ts`, `narrative.test.ts`, `public-search.test.ts`; check public projection has no tourDraft or source-only keys.
- [x] Commit Task 2 changes: `feat: enforce reviewed tour metadata in canonical CMS publication`.

### Task 3: Public tour discovery, details and truthful SEO

**Files:** Create `src/modules/tours/infrastructure/published.ts`, `src/modules/tours/seo.ts`, corresponding unit tests, `src/components/tours/{tour-directory,tour-detail,tour-hero}.tsx`, `src/app/tours.css`, `src/app/fa/tours/error.tsx`; modify `src/app/fa/tours/page.tsx`, `[slug]/page.tsx`, `src/app/fa/layout.tsx`, `src/app/sitemap.ts`, `src/modules/seo/route-policy.ts`; create `src/app/fa/tours/page.test.tsx`, update sitemap tests.

**Interfaces:** `PublicTour={id:string;slug:string;title:string;body:string;publishedAt:Date;tour:TourDefinition|null}`; `readPublishedTours():Promise<PublicTour[]>`, `getPublishedTour(slug:string):Promise<PublicTour|null>` validate non-null snapshots and exclude malformed published definitions. Shared public Content projection must similarly exclude malformed tour snapshots so search, narrative references and sitemap cannot reintroduce invalid items. `tourStructuredData(item:PublicTour,origin:string):string` emits factual dated schema or WebPage for undated legacy; list schema uses ItemList. UI consumes Task 1 sections and Task 2 public references.

- [x] Write tests: legacy undated label; category/search filtering; mixed future/past dates visible in matching sections; 13 completed entries do not hide upcoming; stable ties and query-preserving page URLs; invalid query avoids discovery read; DB errors propagate to retry boundary; public details omit draft fields. Assert no Offers/ratings/prices in schema, cancelled event status is truthful, archived/malformed snapshots absent from sitemap, filtered canonical remains `/fa/tours` and noindex.
- [x] Run focused unit tests and existing SEO/sitemap tests; verify RED.
- [x] Implement SSR index/detail, full-width responsive illustrative hero using the existing labelled conceptual desert asset, four category entry points, independent sections, all-schedule detail, organizer/contact/conditions and eligible Experience links. Use safe contact plain text and `/fa/contact` fallback; no arbitrary unvalidated URL injection. Add retry/error and invalid/empty reset states. No segment `loading.tsx` above details; call notFound before streaming. Keep the English route unchanged.
- [x] Run focused tests/typecheck and HTTP-check unknown slug yields 404 against the updated disposable preview. Record any check requiring migration restart as pending until Task 5, not passed.
- [x] Commit Task 3 files: `feat: publish scheduled tour and event discovery`.

### Task 4: Complete tour manager and site entry points

**Files:** Create `src/modules/tours/application/form-state.ts` and test, `src/components/tours/tour-form.tsx` and test, `src/app/fa/admin/tours/{page.tsx,actions.ts,actions.test.ts}`, `[id]/page.tsx`, `[id]/preview/page.tsx`, `src/components/tours/home-tours.tsx`; modify `src/app/fa/admin/content/{page.tsx,actions.ts,[id]/page.tsx}`, `src/app/fa/admin/{page.tsx,layout.tsx}`, `src/components/home/traveli-home.tsx`, `src/components/navigation/{public-navigation,public-footer}.tsx`, `src/app/home.css`, existing home/navigation tests.

**Interfaces:** `parseTourForm(data:FormData):{title:string;body:string;tourDraft:TourDefinition}` with whitelisted scalar fields and bounded JSON schedule/Experience arrays; `TourFormState={status:'idle'|'saved'|'error';message?:string;fields?:Record<string,string>;values?:Record<string,string>}`. Guarded `createTourControlled`, `editTourControlled`, `moveTourControlled` Server Actions invoke canonical service and never trust client actor/state/version. Preview route reads saved draft after Admin guard and is noindex. `HomeTours` consumes published reader; no fabricated samples.

- [x] Write tests for guest denial, forbidden role, duplicate scalar fields, invalid schedules retained in error values, stale-version message, pending controls, add/remove schedule rows and Experience selection. Assert generic tour editor/creation redirects to dedicated management. Assert home order equipment/souvenirs/gallery/tours/stays/Jeweli and header five tour links; prior logo/menu behavior must remain intact.
- [x] Run focused action/component/home/navigation tests; verify RED.
- [x] Implement manager list/create/editor, repeatable schedule rows, status/version, labelled controlled errors, workflow and authenticated preview. Render schedule input as explicit ISO strings with timezone label rather than silently interpreting datetime-local in the machine timezone. Route tour creation from generic CMS before side effects, redirect existing tour editing, and enforce validation at service level regardless of UI. Add dashboard/navigation, home section, footer and dedicated glass dropdown; remove redundant Discover offer link. Preserve unrelated UI hunks; record overlap rather than sweeping existing changes into commits.
- [x] Run focused tests then lint/typecheck. Browser-check keyboard dropdown and responsive layout during Task 5. Use same Content record for every public/admin link.
- [x] Commit only attributable Task 4 changes: `feat: manage tour schedules and connect site navigation`.

### Task 5: Verification, visual QA and delivery evidence

**Files:** Create `docs/implementation/tours-events-v0.1.0.md`; update the sitemap gap report only for demonstrated progress; update plan checkboxes as steps finish. Store logs/screenshots in `.local/tours-events-*`; permanent report references exact evidence and limitations.

- [x] Run full `npm test`, `npm run test:integration`, `npm run lint`, `npm run typecheck`, `npm run build` with safe build-only environment configuration. Preserve command exits/counts; integration uses existing native isolated PostgreSQL configuration. Do not claim production deployment or real payment verification.
- [x] Restart only the confirmed project preview if required; verify `/fa`, `/fa/tours` and existing storefront/stays routes. Through browser UI, create explicitly labelled QA tour linked to eligible published test narrative, review/publish, filter/category, open detail and protected preview, edit draft without live change, archive and confirm actual HTTP 404. Withdraw QA tour after checks; do not insert test programs as real inventory.
- [x] Save screenshots390/1440 and DOM viewport/overflow measurements768/1280; verify keyboard Escape/focus, logo centering and home order. Browser attachment failed during final recapture; this documented execution ruling replaces the four-artifact capture target. Separate automated browser regression suite was not run; manual end-to-end browser checks were completed.
- [x] Request one independent whole-change code review using requesting-code-review skill after native implementation; fix reproduced findings with regression tests and rerun affected/full acceptance gates as needed. No delegation before the execution workflow explicitly calls for review.
- [x] Write versioned delivery/change log, mark GAP-20261019-01/11 only to the extent tests prove completion, preserve other gaps as open, commit new delivery files. Use finishing-a-development-branch skill; offer local merge, PR or keep branch without performing unrequested integration.

## Plan self-review / approval gate

All nine spec sections mapped to Tasks1–5 and executed. Public/draft types remain distinct; canonical publication protects all CMS entry points. Owner approved written design and Native execution. See delivery v0.1.0 for observed evidence, review fixes, the deferred raw-whitespace query Minor and responsive screenshot limitation. No booking or Collections implementation was added.
