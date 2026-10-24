# Global Destinations and Interactive Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Iran/world destination discovery, an integrated interactive map, governed city-to-content recommendations, complete admin management, the destination header menu and exactly one new Home editorial card.

**Architecture:** A canonical TravelPlace hierarchy underpins editorial Destination revisions. Existing sources retain their publication contracts and acquire transactional, revision-bound city projections; public readers consume only currently eligible published revisions. Leaflet is a lazy client presentation over the same bounded server discovery query, not an independent database or permission system.

**Tech Stack:** Existing Next.js/React/TypeScript, Prisma/PostgreSQL, Zod, Vazirmatn, Vitest, Playwright; pinned Leaflet 1.9.4 and compatible typings. Existing audited workflow and session roles remain.

**Spec:** `docs/superpowers/specs/2026-10-20-destinations-map-design.md` (owner-approved 2026-10-20).

**Status v0.1.1 (2026-10-20):** Owner subsequently approved implementation («بله»). Executed natively in the existing isolated worktree. Code and targeted regression fixes exist; final independent review is incomplete and browser checks remain unperformed. No local merge, deployment or Frozen approval implied. See `docs/implementation/2026-10-20-destinations-map-v0.1.0.md` for actual evidence rather than treating the original checklist as proof.

**Change Log:** v0.1.1 — corrected approval/execution status and linked delivery evidence; original task instructions retained as the implementation baseline, not retroactively checked off without their full completion contracts.

## Global Constraints

- **No separate new destinations section on Home.** Exactly three cards in the existing editorial section; preserve six existing shop/gallery/tour/stay sections.
- Header order: **مقاصد سفر | گالری | ارتباط | عضویت**. Keep logo, existing utilities, glass panels/unframed triggers, store-specific identities and readable sizing.
- Directory page size **12**; map maximum **200** eligible markers. No implicit viewport-query mutation.
- Coordinate release modes **EXACT / APPROXIMATE / HIDDEN**; hidden precise coordinates never enter public HTML, JSON, markers, metadata, image metadata or directions URLs.
- **Draft → Internal Review → Approved → Published → Archived**; Admin/Super Admin, expected-version writes, immutable revisions, transactional projections/audit and no public draft reads.
- Old snapshots without canonical-place fields and old destination filter URLs remain valid. No automatic name-based merge, presumed Iran assignment, legacy id rewrite or production seed publication.
- First implementation includes functional admin, relationships, all required sections, city/detail/map paths and Iran/world support. It does not defer backend connections as decorative future work.
- Published source eligibility/permissions remain authoritative; no change to membership, cart, checkout, reservations or gallery entitlements. Separate unfinished ratings plan stays open.
- Leaflet **1.9.4**, not 2.0 alpha. Tile host is configured/allowlisted, attribution visible, no bulk/offline tile prefetch, no automatic user geolocation or third-party geocoding of search keystrokes.
- Prior browser access denial remains binding: no alternative Playwright/CDP/browser workaround. Author tests; record visual execution as unverified unless policy/access genuinely changes.
- Additive migrations only; source files/owner data preserved. No merge into original checkout, production migration, purchase, push or deployment inferred.

## Review Focus

1. Same-name cities, country-without-region and Persian/Arabic spelling variants must not collapse or cross-link jurisdictions (Tasks 1/6).
2. Concurrent source publication/archive and draft edits must not leave stale city recommendations or leak another revision (Tasks 2–4/6).
3. HIDDEN/APPROXIMATE coordinates must not escape via map bounds, RSC props, directions, imagery or errors (Tasks 2/6/7).
4. Delayed map loading, Strict Mode remounts, stale selection, tile failure and polar/antimeridian points must leave usable truthful list journeys (Task 7).
5. Fractional viewport widths, long localized menu titles and zero/one news item must preserve unique controls and exactly three nonduplicate Home cards (Task 8).

## Preflight and execution ledger

- [ ] Read approved spec, this plan and applicable AGENTS/Next guides; retain existing linked worktree `code-worktrees/souvenir-shop`, branch `codex/home-navigation-redesign`.
- [ ] Record HEAD, dirty tracked/untracked paths and hashes in `.superpowers/sdd/2026-10-20-destinations-map/progress.md`. Current baseline includes earlier uncommitted header, retail, origin and rating files; preserve them, do not reset or silently claim they are part of this feature. Prior origin migrations `202610190003` and `202610190004` are current schema dependencies; do not rewrite them.
- [ ] Run current unit/DB baseline, Typecheck/Lint and record exact outcomes before adding new tests. Previously reported 406 unit / 109 DB passes are historical, not a fresh baseline.
- [ ] Inspect fixture DB runner/preview ancestry before Prisma generation: Windows preview may lock its DLL. Stop only verified project preview processes if needed and restart after regeneration, not unrelated Node/Postgres processes.
- [ ] Per task: RED → minimal GREEN → full relevant regression; use `apply_patch`, explicit path staging and focused commits. Do not stage unrelated dirty files. Keep source/prerequisite ownership visible in the ledger.

## File and interface map

Create focused modules under `src/modules/destinations/`: domain `types.ts`, `validation.ts`, `discovery.ts`; application `geography.ts`, `service.ts`, `repository.ts`, `form-state.ts`; infrastructure `geography.ts`, `repository.ts`, `publication-links.ts`, `published.ts`, `related.ts`, `index.ts`; `media.ts`. Client-only map lifecycle is under `src/components/destinations/map-controller.ts`, separate from route and repository code.

Shared contracts defined by Tasks 1–2:

```ts
type PlaceKind = 'COUNTRY'|'REGION'|'CITY';
type DestinationCategory = 'PRISTINE'|'HISTORICAL'|'NATURAL'|'PHOTOGRAPHY';
type PlaceOption = {id:string;kind:PlaceKind;label:string;countryId:string;regionId?:string};
type Coordinate = {latitude:number;longitude:number};
type ReleasedLocation = {mode:'EXACT'|'APPROXIMATE';point:Coordinate}|{mode:'HIDDEN'};
type SourceKind = 'stay'|'souvenir'|'narrative'|'tour';
type PublishedPlaceOwner = {kind:'stay'|'souvenir'|'narrative';id:string;revisionId:string}
 | {kind:'tour';id:string;revisionVersion:number};
```

`Actor` is `{id:string}` from session; repository transactions re-read active user and actual roles rather than accepting client role claims. Geography `save(actor,input)` takes immutable id, kind, parentId, labels/aliases/source and expectedVersion (0=create). New place ids follow bounded safe ASCII identifiers; separate globally unique slug is stable. Existing origin ids are not replaced.

### Task 1: Additive schema and governed geography

**Files:** Modify `prisma/schema.prisma`; create `prisma/migrations/202610200001_destinations_geography/migration.sql`, domain types/validation, application and infrastructure geography files above; tests `src/modules/destinations/domain/geography.test.ts`, `tests/integration/destination-geography.test.ts`.

**Interfaces:** Produce `GeographyService.save(actor,input):Promise<PlaceOption>`, `listCityOptions(actor,{q?,countryId?,regionId?}):Promise<PlaceOption[]>` (max 50), `bindLegacy(actor,{originProvinceId?|originCityId?,placeId,expectedVersion}):Promise<void>`, and `validateCityPlaceIds(tx,ids:string[]):Promise<void>` (deduplicated max 20 CITY records). Public APIs never import the admin service.

- [ ] **RED:** Fixtures create COUNTRY→REGION→CITY and COUNTRY→CITY; assert same name yields different ids/country labels; reject cycles, incompatible country, CITY parent, unknown/retired ids, forged admin, stale version and identity reparenting. Bind exactly one legacy origin field, enforce kind/parent match, uniqueness and audit; never infer IR from a Persian name.
- [ ] Run `npx vitest run src/modules/destinations/domain/geography.test.ts` and `npm run test:integration -- tests/integration/destination-geography.test.ts`; confirm expected missing-feature failures.
- [ ] Implement all schema tables needed by later tasks in this one additive migration: TravelPlace (id/kind/parent/country/slug/labels/aliases/source/version/status), OriginPlaceBinding (unique legacy province or city FK, unique place, XOR check), Destination, DestinationRevision, PublishedDestinationPlace and the four source projections described below. Add `SouvenirProfile.destinationPlaceIds String[] @default([])` for draft persistence. Preserve the current schema's older additions. Add parent/country and revision-ownership FKs, bounded-kind checks, required indexes and active CITY-page uniqueness.
- [ ] Geography writes use trusted role recheck, bounded input, optimistic versions and a documented advisory lock for hierarchy/binding writes; deterministic row locks for existing records. Define/delete no broad data; direct registry changes are audited operational configuration, not draft content. Retired/referenced identity cannot be repurposed.
- [ ] GREEN: focused unit/DB tests, `npm run db:generate` and Typecheck. Commit only new migration/domain/geography changes and intentional schema additions: `feat: add governed global destination geography`.

**Physical projection contracts:** PublishedDestinationPlace links destination+own revision+place with role COUNTRY/REGION/CITY/NEARBY_CITY. Source tables PublishedStayPlace, PublishedSouvenirPlace, PublishedNarrativePlace use `(sourceId,placeId)` key and composite `(sourceId,revisionId)` FK to their owner's revision; PublishedTourPlace uses `(sourceId,revisionVersion)` FK to ContentRevision `(contentId,version)`. Add place/revision lookup indexes. Existing source publication pointers remain canonical, not replaced by these joins. CITY page uniqueness is a partial unique index on its published city id while published; ATTRACTION cannot claim that key.

### Task 2: Destination publication, safe coordinates and media

**Files:** Create destination application service/repository, infrastructure repository/publication-links and media files; domain validation tests; `tests/integration/destination-publication.test.ts`, `tests/integration/destination-media.test.ts`.

**Interfaces:** `DestinationService.create/get/list/edit/move(actor,...)` follows current accommodation service signatures and expectedVersion policy. Produce `publicDestinationDefinition(snapshot):PublicDestinationDefinition`, `releasedLocation(snapshot):ReleasedLocation`, `syncPublishedPlaceLinks(tx,owner:PublishedPlaceOwner,cityIds:string[]):Promise<void>` and `clearPublishedPlaceLinks(tx,kind:SourceKind,id:string):Promise<void>`. Sync is consumed only inside source publication transactions after successful owner CAS.

- [ ] **RED:** Assert draft edits preserve public snapshot; stale publish loses; two simultaneous canonical CITY publications cannot both win; cross-owner revision pointer fails at DB; archive after edits withdraws all exposure. Validate category allowlist, source/checked date, coordinate pairs and ranges, media rights and own-place type. Serialize a HIDDEN exact point `(12.34567,76.54321)` and assert neither number appears anywhere in the public DTO; APPROXIMATE releases only separately approved `(12,76)`. Check safe media and external URL boundaries.
- [ ] Run `npx vitest run src/modules/destinations/domain` plus focused publication/media DB files; observe RED.
- [ ] Implement `DestinationInput` with kind, primaryPlaceId, nearbyCityIds, title/slug/introduction/body, categories, source/checked date, private exact point, separately approved public approximate point, mode, rights-evidenced media, bestMonths (1–12), shortTrip/editorPick/featuredOrder and optional documented popularity evidence. Private precision/source details are admin-only. EXACT requires a valid exact pair; APPROXIMATE requires its independent public pair; HIDDEN returns no point. Draft optionality does not weaken publication requirements.
- [ ] Publish under owner/user/record locks and CAS, create immutable revision and same-owner pointer, replace destination-place projections and audit atomically. Enforce CITY primary geography and attraction CITY/REGION placement; snapshot public labels so a source's unpublished edits never replace public geography labels. Archive clears public pointers/projections, not history.
- [ ] Media registry supports vetted destination assets; rights/visibility/provider checks on publish and every public read. Reject metadata-bearing imagery until sanitized/verified; never claim private coordinates are hidden while GPS/XMP remains in a served asset. No general upload subsystem is invented.
- [ ] GREEN: focused unit/DB suites, Typecheck, then commit `feat: add audited destination publication and safe location release`.

### Task 3: Published city associations for stays and souvenirs

**Files:** Modify `src/modules/accommodations/domain/validation.ts`, `application/form-state.ts`, `infrastructure/repository.ts`, relevant admin editor pages/actions and `src/components/accommodations/stay-form.tsx`; modify products domain types/validation, form-state, repository definition/profile conversion and `src/components/products/product-form.tsx`; tests `tests/integration/destination-retail-stays.test.ts` and adjacent unit tests. Use Task 2 helpers, not independent relationship logic.

**Interfaces:** New optional root `AccommodationInput.destinationPlaceIds:string[]` and nested `SouvenirProvenance.destinationPlaceIds:string[]` within `ProductInput.souvenir` (max 20 unique CITY ids), absent parsed as empty. Do not add a root ProductInput field. Preserve existing destinationSlug/name and origin fields. Pass validated city options from Task 1 to existing forms; do not trust hidden client names or roles.

- [ ] **RED:** Publish sources with cities A/B; assert projections contain only those source revision ids. Edit draft to C: public joins stay A/B. Republish: C replaces A/B atomically. Archive: no public joins. Old snapshots without field still parse; old destination URLs still filter as before. Forged place/country and ordinary non-Souvenir product city metadata are rejected. Another source's publication must not change owned fixtures.
- [ ] Run relevant domain/form tests and `npm run test:integration -- tests/integration/destination-retail-stays.test.ts`; record RED.
- [ ] Implement optional fields, safe form parsing/options and source repository conversion. Persist `souvenir.destinationPlaceIds` in the Task 1 `SouvenirProfile.destinationPlaceIds` column so rebuilding a ProductRevision preserves the nested value. No price/stock/checkout eligibility change. At successful publish sync joins; archive clears them in the same transaction. Validate CITY ids on save and again at publish.
- [ ] GREEN: new tests plus existing accommodation, souvenir, inventory/cart/checkout regressions and full unit suite. Commit `feat: connect stays and souvenirs to published city identities`.

### Task 4: Multi-city journeys, experiences and international tours

**Files:** Modify narrative domain types/validation, form-state/repository, `src/components/narrative/editor-form.tsx`, related admin pages/actions; modify `src/modules/tours/domain/types.ts`, `validation.ts`, tour form-state and `src/components/tours/tour-form.tsx`, admin tour pages/actions and `src/modules/content/infrastructure/repository.ts`; test `tests/integration/destination-narrative-tours.test.ts` and adjacent unit suites.

**Interfaces:** Same optional `destinationPlaceIds:string[]` within NarrativeInput and TourDefinition snapshots. Tours use their existing Content publishedRevision integer/version; do not substitute draft Content.version or invent a second tour entity.

- [ ] **RED:** Two-country tour links both city pages after publication; draft itinerary city edits remain private; legacy tour/narrative snapshots work. Journey archive removes its city recommendation, experience with no eligible published Journey is not surfaced. Concurrent republish/archive cannot revive an old location revision. News/page records cannot acquire tour projections.
- [ ] Run adjacent validators/forms and focused DB file, confirming RED.
- [ ] Implement editors/parsers, city validation and task-2 join synchronization inside existing source publication/archive transactions. Keep Narrative parent and tour Experience validation/permissions. Joins have exact owner/revision FKs and current-pointer rechecks. Invalidate affected destination/public layout views through a shared `invalidateDestinationConsumers(placeIds:string[]):Promise<void>` server helper in destination infrastructure/index.ts; no revalidation from a client module.
- [ ] GREEN: new suite plus narrative/tour/content regressions and full unit suite. Commit `feat: connect multi-city travel narratives and tours`.

### Task 5: Complete admin geography/destination management and previews

**Files:** Create `src/app/fa/admin/destinations/page.tsx`, `actions.ts`, `[id]/page.tsx`, `[id]/preview/page.tsx`, `geography/page.tsx`; components `destination-form.tsx`, `geography-form.tsx`, `place-picker.tsx` under `src/components/destinations`; destination form-state; modify `src/app/fa/admin/page.tsx`; route/action/form tests.

**Interfaces:** Server actions `createDestination(previous:DestinationFormState,data:FormData)`, `editDestination(id,version,previous,data)`, `moveDestination(id,version,next,previous,data)`; geography actions `savePlace(previous,data)` and `bindOrigin(previous,data)`. Form state `{status:'idle'|'saved'}|{status:'error';code;values;fieldErrors?}`; return safe known codes, preserve submitted values and do not serialize raw DB errors. Place picker consumes serialized PlaceOption values and submits ids only.

- [ ] **RED:** Guests redirect before reading drafts; nonadmins denied; each action independently authorizes; stale forms keep text/ids without retry. New country/region/city, no-region city, explicit origin binding, destination categories, release mode/media/source and featuring controls actually save via repositories. Authorized noindex preview cannot issue public media access for a draft. Source editor options do not expose draft destination content.
- [ ] Run new action/form/page tests and focused admin DB cases; confirm RED.
- [ ] Implement all management paths and workflow using Tasks 1–4, including explicit mapping suggestion confirmation (no fuzzy auto-apply). Reject invalid binds and show ambiguous/unknown records clearly. A preview-only media route, if needed, must reauthorize Admin/session on every read and never reuse public permission based on an id alone.
- [ ] GREEN: unit/DB boundaries, Typecheck, then commit `feat: add destination and geography administration`.

### Task 6: Unified discovery, related public content, SEO and bounded queries

**Files:** Create destination domain discovery and infrastructure published/related; modify `src/app/sitemap.ts`, `src/modules/search/local-provider.ts`, `src/modules/seo/route-policy.ts` and tests; create `tests/integration/destination-discovery.test.ts`, `destination-related.test.ts`.

**Interfaces:** `parseDestinationQuery(input:Record<string,string|string[]|undefined>,now:Date):DestinationQuery`; `discoverDestinations(query,now,client=db):Promise<DestinationDiscovery>`; `readPublishedDestination(slug,client=db):Promise<PublicDestination|null>`; `readRelatedCityContent(cityId,{kind?,page?},client=db):Promise<RelatedGroups>`; `readDestinationMenu(client=db):Promise<DestinationMenuItem[]>` (take 5). DTOs contain only released location/media URLs, no raw Prisma revisions.

`DestinationQuery`: q≤200; single country/region/city ids; category `popular|pristine|historical|natural|photography|short-trip|editor-pick`; season `now` or Gregorian month 1–12; positive page≤10000; view `list|map`; optional west/south/east/north bounds with intentional area action. Repeated/unknown-in-value/incompatible fields fail closed. `DestinationDiscovery` returns page items,total,pageSize:12,markers≤200,truncated and eight bounded section lists. Each section at most 6; sections only on unfiltered overview. Month `now` uses injected clock in Asia/Tehran, not untestable component wall clocks.

`RelatedGroups`: stays/souvenirs/journeys/experiences/tours, each `{items:PublicRelatedCard[],total,page,pageSize:6}`. Preserve Narrative eligibility rules; keep Experiences distinct from Journey travel diaries. More-results links stay on the city detail, `?related=stays&relatedPage=2#related-stays` etc., not to an unimplemented filter on another module. Each target resolved via the existing published reader and current owner pointer; show service-unavailable separately from empty.

- [ ] **RED:** Iran/foreign same-name fixtures never cross-match; Persian ی/ک/half-space aliases find correct candidate labels. Region-less city, contradictory filters, repeated arrays, invalid bounds and overlong q behave deterministically. Rows/markers honor identical filters; >200 releases truncation flag. Unknown/archived slugs 404; private metadata never reaches JSON. Race source archive during related lookup cannot expose its body/old slug; use owned DB fixtures and deterministic transaction barriers.
- [ ] Run discovery units and focused DB files; confirm RED.
- [ ] Implement bounded indexed queries against published projections and validated snapshots; no whole-catalog per-marker lookup. Typed batch target readers select ids first and validate exact current revision in the fetched result; do not filter only after fetching every record. Normalize for search, never for identity. HIDDEN excluded from markers/bounds and structured data; approximate point only when approved. Deny seedOnly previews in production public/search/menu.
- [ ] Add own published destination entries to sitemap/search. Filtered/map/admin/preview/invalid states noindex with safe canonicals; evidence-free popular fallback is «مقاصد پیشنهادی», never fabricated analytics. Source popular evidence is admin-only except approved public attribution.
- [ ] GREEN: relevant new tests, search/sitemap regressions, Typecheck; commit `feat: add published destination discovery and city recommendations`.

### Task 7: Interactive map and functional public destination journeys

**Files:** Create `src/components/destinations/map-controller.ts`, `destination-map.tsx`, `destination-explorer.tsx`, `destination-card.tsx`, `destination-detail.tsx`, `destination-search.tsx`; `src/app/fa/destinations/page.tsx`, `[slug]/page.tsx`, `loading.tsx`, `error.tsx`; `src/app/api/destinations/[id]/media/[mediaId]/route.ts`; `src/app/destinations.css`; `src/modules/destinations/map-config.ts`, `directions.ts`; modify package.json/lockfile and root CSS imports. Tests adjacent controller/config/directions/components and route tests; author `tests/e2e/destinations.spec.ts`.

**Interfaces:** `DestinationExplorer({discovery:DestinationDiscovery,query:DestinationQuery,mapConfig:PublicMapConfig})` owns selected id; `DestinationMap({markers,selectedId,onSelect,config})` consumes public markers only. `createMapController(element,config,onSelect):Promise<{setMarkers(markers):void;select(id:string|null):void;destroy():void}>`. Config is server-validated HTTPS tile host/template+attribution+zoom bounds, not arbitrary editor HTML or a hidden server fetch. `destinationDirections(point:Coordinate):string` emits allowlisted `https://www.google.com/maps/dir/?api=1&destination=...` via URLSearchParams, never user-supplied JavaScript.

- [ ] **RED:** Controller tests use a specific injected Leaflet adapter, not a mock component: assert marker/card selection, stale selected id clearing, delayed mount disposal, cleanup on Strict Mode remount, resize, capped marker input, tileerror→unavailable callback and empty result map state. Directions rejects invalid points; no HIDDEN public DTO contains a URL. Popup text fixture `<img onerror=...>` remains inert text. Unsupported polar point |lat|>85.05112878 remains available in list/directions with an honest projection-limit message, never silently moved to a false latitude; antimeridian bounds handled explicitly.
- [ ] Run controller/config/directions/public-page unit tests; confirm RED.
- [ ] Install pinned Leaflet 1.9.4 plus compatible typings only after network approval if required; verify official docs from spec, license/lockfile and exact package compatibility. Client-only lazy map lifecycle, safe DOM text popups, resize handling and accessible list alternative. Tile errors leave real cards/search operational, not a fake map. Isolate Leaflet CSS from editorial images, preserve attribution and reduced-motion controls. No automatic geolocation or telemetry. PublicMapConfig contains no provider secrets.
- [ ] Implement overview with all eight sections, country→region→city search (selected city opens real detail), integrated list/map view and persistent GET filters. Implement city/attraction details using Task 6 related groups, correct nearby/gateway labels, empty/error states, sources/checked dates, optional notes and explicit external directions. Add truthful map-provider privacy notice.
- [ ] Serve only eligible public media via authorized published-reader checks; metadata-bearing imagery not released. Cards without authorized images use honest placeholders/conceptual caption, not invented place photos.
- [ ] GREEN: focused unit/route tests, full units, Typecheck/Build. Author visual/keyboard and network-failure E2E checks but do not execute prohibited browser automation. Commit `feat: add interactive destination map and public journeys`.

### Task 8: Header menu and exactly three Home editorial cards

**Files:** Modify `src/components/navigation/public-navigation.tsx`, `site-frame.tsx`, `src/app/[locale]/layout.tsx`, `src/app/fa/layout.tsx`, `src/components/home/traveli-home.tsx`, `src/app/home.css`, corresponding navigation/home/layout tests and `tests/e2e/ux.spec.ts`.

**Interfaces:** Server layouts call Task 6 `readDestinationMenu` and serialize only `DestinationMenuItem {id,title,href,publicImageUrl?}`; optional `destinationMenu` prop flows through SiteFrame to PublicNavigation. No DB import into client navigation. Header component defaults to an empty menu, never hardcoded fabricated popular cities.

- [ ] **RED:** Assert ordered home-left destination/gallery/contact/membership controls, unique desktop/mobile/internal ids, no hidden duplicate accessible triggers, exactly 3 editorial articles for 0/1/2 published source stories, exactly one destination card and unchanged six store sections. Long Persian label, 1320.5px width and narrow mobile checks authored for real rendering; static markup never certifies visual alignment. Menu drops archived/draft entries and caps at5.
- [ ] Run navigation/layout/home unit tests; confirm RED.
- [ ] Add disclosures and working all/map/search/season links, preserve closing/focus behavior and existing configured Contact links. A menu lacking 3 eligible entries displays only real entries. Keep one sizing/gap token system; wrap utilities deliberately before collision with centered logo. Do not add a new destinations shop-style section.
- [ ] Preserve up to two existing story cards; fill missing slots with distinct current editorial fallback journeys, then add destination card, all in existing editorial section. Responsive three-column/grid wrapping; shared Traveli palette and honest imagery.
- [ ] GREEN: full unit suite, Typecheck/Lint/Build, HTTP smoke, authored responsive tests; commit `feat: add destination navigation and home discovery card`.

### Task 9: Sourced local examples and populated migration/restore evidence

**Files:** Create `src/modules/destinations/infrastructure/seed.ts`, `config/destination-preview-fixtures.json`, `tests/operations/destination-migration.test.ts`; modify `prisma/seed.ts`, `vitest.restore.config.ts` to include the exact new operations test, and appropriate preview fixture tests. Do not edit actual owner records.

**Interfaces:** `seedDestinationPreview(database:PrismaClient):Promise<void>` runs only nonproduction, with seedOnly entries and source/checked-date/rights metadata. `reviewLegacyPlaceCandidates(actor,sourceKind,id)` returns suggestions plus reasons; only Task 5 explicit approval binds and source republish makes canonical joins effective.

- [ ] **RED:** Production seed guard prevents fixture publication; repeats are idempotent and do not overwrite editor changes. Examples contain Iran and another real sourced country without claiming fabricated popularity or commercial inventory. Populated baseline snapshot remains unchanged through new migration and dump/restore; no implicit canonical joins appear for legacy text-only records.
- [ ] Build an isolated DB harness applying pre-20261020 migrations, insert representative published source snapshots, then apply new migration. Compare historical fields/revision bodies/checksums before/after and test rollback/recovery by restore to another disposable DB; never downgrade or delete owner data. Run `npm run test:restore` with both operations files included.
- [ ] Implement 3–5 real geographic preview examples only after official source verification of names/coordinates and licensed/conceptual image provenance; document which fixture is CITY vs ATTRACTION. Seed only local preview, do not auto-publish owner production content or create fictional hotel/souvenir offers. Admin blank state remains functional.
- [ ] GREEN: fixture/migration/restore tests and old URL/snapshot regressions; commit `test: verify destination fixtures and populated migration recovery`.

### Task 10: Final integrated verification, review and handoff

**Files:** Create `docs/implementation/2026-10-20-destinations-map-v0.1.0.md`; update ledger, implementation changelog and only affected feature documentation.

- [ ] Run fresh `npm test`, `npm run test:integration`, `npm run test:restore`, `npm run typecheck`, `npm run lint`, configured `npm run build` and `git diff --check`. Use existing synthetic build settings in `scripts/verify-clean.mjs`, never actual secrets. Report all named failures rather than dismissing unrelated test failures silently.
- [ ] Restart the verified local preview if necessary and HTTP-check discovery, valid/invalid filters, map view, published city/attraction, missing slug404, protected media, country/region/city hierarchy and related target navigation. Read logs for sanitized failures. Map canvas/network and keyboard screenshots remain a separate check; without permitted browser execution label them **Unverified**.
- [ ] Measure representative discovery/query bounds and related-content query counts on fixtures: 12/page, ≤200 markers, per-group pagination and no source-wide query per marker. Report observed timings/query counts and fixture sizes, not an invented capacity/readiness percentage.
- [ ] Native execution: request one fresh final code reviewer on the available strongest suitable review model; supply approved spec, this plan, exact patch/range and limits. No proactive implementation subagents under Native. Fix Critical/Important findings with regression tests; document minor decisions and all declined-to-judge areas. If Subagent-driven is chosen instead, follow its task/review gates explicitly.
- [ ] Write report: paths changed, migrations, approved vs proposed decisions, sources/provider policy, exact commands/results, local URLs, true empty content and deferred independent ratings debt. Update spec/plan execution status only to what evidence supports. Preserve existing decision ids; do not invent approvals in the project's Decision Log.
- [ ] Focused final docs commit; retain original checkout, production, external accounts and deployment unchanged unless separately authorized. Offer local inspection; do not call project Frozen or production-ready.

## RED assertion anchors

These are minimum literal assertions for the named task tests, not substitute implementations. Set up the owned fixtures described in each RED step and exercise real service/query boundaries; local result names below denote those fixture results.

```ts
// Task 1: same-name cities in different countries retain distinct identities.
expect(cityIR.id).not.toBe(cityForeign.id);
expect(cityWithoutRegion.regionId).toBeUndefined();
// Task 2: HIDDEN releases no location, APPROXIMATE releases only approved point.
expect(releasedLocation(hiddenSnapshot)).toEqual({mode:'HIDDEN'});
expect(JSON.stringify(hiddenPublicDTO)).not.toContain('12.34567');
expect(JSON.stringify(hiddenPublicDTO)).not.toContain('76.54321');
expect(releasedLocation(approximateSnapshot)).toEqual({mode:'APPROXIMATE',point:{latitude:12,longitude:76}});
// Task 3: draft edits never replace the published city projection.
expect(afterDraftEdit.cityIds.sort()).toEqual(['city-a','city-b']);
expect(afterRepublish.cityIds).toEqual(['city-c']);
expect(afterArchive.cityIds).toEqual([]);
// Task 4: use the published tour revision version, not the later draft version.
expect(tourLinks.map(link=>link.revisionVersion)).toEqual([publishedVersion,publishedVersion]);
expect(ineligibleExperienceResults).toEqual([]);
// Task 5: stale forms preserve values and never silently overwrite content.
expect(staleFormResult).toMatchObject({status:'error',values:submittedValues});
expect(await destinationService.get(adminActor,destinationId)).toMatchObject({version:winningVersion});
// Task 6: bounded results and truthful truncation on a 201-marker fixture.
expect(discovery.pageSize).toBe(12);
expect(discovery.items.length).toBeLessThanOrEqual(12);
expect(discovery.markers).toHaveLength(200);
expect(discovery.truncated).toBe(true);
// Task 7: lifecycle and safe directions contracts.
expect(adapter.remove.mock.calls).toHaveLength(1); // one destroy per controller
expect(new URL(destinationDirections({latitude:12,longitude:76})).searchParams.get('destination')).toBe('12,76');
expect(popupElement.querySelector('img')).toBeNull(); // injected markup is text
// Task 8: repeat for zero, one and two eligible source stories.
expect(editorialArticles).toHaveLength(3);
expect(destinationEditorialArticles).toHaveLength(1);
expect(homeLeftLabels).toEqual(['مقاصد سفر','گالری','ارتباط','عضویت']);
// Task 9: migration/restore preserve pre-existing records byte-for-byte.
expect(afterMigrationSnapshot).toEqual(beforeMigrationSnapshot);
expect(restoredSnapshot).toEqual(afterMigrationSnapshot);
expect(productionFixturePublications).toHaveLength(0);
```

Task 10 verification uses actual exit codes, HTTP status assertions and recorded query counts; no test count or visual pass is hardcoded from historical results.

## Self-review / handoff

- Coverage: spec sections1–5→Tasks6–8; section6→Tasks1–4; section7→Task5; section8→Task7; section9→Tasks6/9/10; all ten acceptance gates→Tasks1–10.
- Interfaces: place/source kind names, revision-id versus tour revision-version, public released-location DTO, query filters and caps, map selection owner and header payload are shared above rather than independently redefined per consumer.
- No implementation body is prescribed where a named interface/test decides it; no placeholder function or unspecified future backend is used as a completion condition.
- Review Focus cases each appear in the named task's RED step. All source fixtures are owned/id-isolated; concurrent global snapshots are not used as preservation assertions.
- Historical gate: approval of the spec alone did not authorize a then-unwritten plan. The owner subsequently approved implementation; this note preserves the sequence, not an outstanding request to approve it again.
