# Journey and Experience implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL superpowers:executing-plans; preserved Native inline authorization, TDD and commit after each task.

**Goal:** Publish and manage linked Journey/Experience narratives with safe public discovery.
**Architecture:** Separate Narrative aggregate and immutable revision definitions, transactional validation and one public visibility projection reused by routes/search/sitemap. Existing Content/Product flows remain compatible.
**Tech Stack:** Installed Next16/React19/Prisma6/Zod4/PostgreSQL/Vitest/Playwright; no dependency additions.
**Spec:** docs/superpowers/specs/2026-10-13-narrative-design.md

## Global Constraints
- fa only; immutable id/kind; safe120-char slugs, title180/body50000; ordered unique parents1–20 only for Experience, links0–40 typed ids.
- Lifecycle Draft/Internal Review/Media Review/SEO Review/Published/Archived; Admin/Super Admin independently; optimistic versioning and immutable publication snapshots.
- Experience public only with a live parent; public target hydration never reads protectedBody; covers public/supported only.
- Routes /fa/journeys and /fa/experiences; brand white/#5EE6ED/#F579D8/#FBC448; no invented copy/production seeds/vendor calls.
- Owner preview/data preserved; disposable PG/clean snapshot verification; migration additive with exact-target backup before owner preview deployment.

## Review Focus
- Last parent archive hides child detail/search/sitemap; one of multiple parents archive does not (Tasks3/4/6).
- Concurrent edits and parent publication/withdrawal cannot bypass version/reference conditions (Tasks2/3/6).
- Changed draft links/copy/media never alter the approved public snapshot (Tasks3/4/6).
- Guessed private gallery/media/product targets cannot leak through relationships or cover endpoint (Tasks3/4/5).
- Failed Admin actions retain all typed definition fields; role/kind/version/URL never client-trusted (Tasks1/5/6).

### Task1: Narrative domain contract
Files: src/modules/narrative/domain/{types,validation,workflow}.ts and domain/contract.test.ts.
Interfaces: NarrativeKind JOURNEY|EXPERIENCE; NarrativeState six states; NarrativeInput {kind,locale,slug,title,body,journeyIds,links,coverMediaId?}; NarrativeEditInput omitkind; NarrativeDocument input+id/state/version/publishedAt/publishedSlug; PublishedNarrative input+id/publishedAt. narrativeInput/narrativeEditInput Zod; narrativeTransition(current,next,roles), narrativePath(kind,slug).
- [x] RED validation: invalid kind/locale/unsafe slug/duplicates/oversized refs; Journey cannot have parents, Experience cannot have zero; exact lifecycle/review return/role rejection and canonical paths.
- [x] Implement minimal pure contract; focused GREEN/typecheck, commit.

### Task2: Durable narrative aggregate
Files: prisma/schema.prisma; prisma/migrations/202610130001_narrative/migration.sql; narrative/application/repository.ts; narrative/infrastructure/repository.ts; tests/integration/narrative.test.ts.
Interfaces: NarrativeRepository.create(actorId,input), get(id), list(kind?), mutate(actorId,id,expectedVersion,change); change edit(input) | move(next). Transactional create/mutate store revisions/audits; validate references, immutable identity and complete same-owner publication pointer. Definition JSON shares domain schema; parent locking stable order, publication checks live pointers. map P2002 duplicate/P2025 notfound; conflicts controlled.
- [x] RED PG create/audit/revisions/identity+revision SQL immutability; stale version and cross-owner pointer rejection; invalid parent/type/target/private media rejected.
- [x] Add schema/migration/repository; generate only in disposable snapshot while owner Prisma DLL held; focused PG GREEN/typecheck, commit. Do not reset owner DB.

### Task3: Workflow service and public projection
Files: narrative/application/service.ts + tests, narrative/infrastructure/{published,index}.ts; tests/integration/narrative.test.ts; narrative/media.ts + tests.
Interfaces: NarrativeService create/edit/move, authorized actor; repository guards again; publication observer. readPublishedNarratives(kind?) returns published DTOs from revision-only select and live-parent filtering; getPublishedNarrative(kind,slug); related public target projection. Cover provider supports(key)/read(key) deterministic local allowlist.
- [x] RED before-repository authorization, transitions, draft preservation; real PG Experience parent gating/multiple parents/archive/republication and concurrency; links stale/private suppression and cover private/unsupported rejection.
- [x] Implement shared reader/service/provider; focused unit+PG GREEN/typecheck, commit.

### Task4: Public narrative pages and discovery
Files: src/app/fa/{journeys,experiences}/{page.tsx,[slug]/page.tsx}; components/narrative/public.tsx; app/api/narrative/[id]/media/route.ts; app/sitemap.ts; modules/search/{search,local-provider}.ts; public-navigation.tsx; related tests.
Interfaces: published reader drives cards/detail/metadata/SEO, actual typed related routes; journey ordered children and Experience parent/target cards, optional safe cover endpoint; search kinds journeys/experiences and sitemap same visible nodes.
- [x] RED escaped snapshot render/metadata/detail404/controlled empty-error states, parent archive discovery exclusion, guessed cover404 and no protected body/key selection.
- [x] Implement responsive RTL lists/hero/details and navigation, focused GREEN/typecheck, commit.

### Task5: Narrative Admin
Files: app/fa/admin/narratives/{page.tsx,actions.ts,[id]/page.tsx}; components/narrative/editor-form.tsx; narrative/application/form-state.ts + tests; admin/layout.tsx/page.tsx; guard/action tests.
Interfaces: server-validated create/edit/move actions and retained NarrativeFormState; reference choices server-owned from implemented modules; independent auth before selectors/queries/actions. Immutable kind/version binding, review stage controls, notFound/members denied; safe errors.
- [x] RED guest/member-before-query/action, kind/locale overrides rejected, controlled validation/duplicate/stale retention including parents/links/cover.
- [x] Implement list/create/editor/reference selectors/workflow; focused GREEN/typecheck, commit.

### Task6: Browser acceptance and deployment to owner preview
Files: tests/e2e/narrative.spec.ts; implementation/narrative-ledger.md and narrative.md; evidence/2026-10-13-narrative; coverage/runbooks.
- [x] Browser RED→GREEN admin publishes parent+child, copy/link draft preservation, archive/republication and multi-parent visibility; guest/member controls, metadata/search/sitemap and mobile keyboard/nooverflow screenshots. Save sequencing corrected after observed failure; all four narrative cases passed.
- [x] One fresh final reviewer (Native skill); one necessary TDD fix pass. Clean ci/generate/lint/typecheck,150 units/36 PG/restore1/browser33/build0; original failed batch3 and its passing replay retained. All264 non-document inputs match; detailed evidence in narrative.md.
- [x] Backed up exact owner development cluster, applied additive migration without seed/reset, regenerated client safely with preview stopped, resumed same data/port; HTTP smoke passed. Existing-table hashes unchanged; external inputs and costs recorded. Task6 committed locally.
