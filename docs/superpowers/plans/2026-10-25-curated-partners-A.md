# Curated Partners — Package A Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for continuous inline execution, task by task. Steps use checkbox (`- [ ]`) syntax. Owner review of this new plan is required before implementation; do not infer plan approval from prior design approval.

**Goal:** Deliver real partner applications, private review coordination, Eli-approved profiles/listings and working public/account/admin UI without direct seller publication.

**Architecture:** Add a bounded `partners` module in the existing monolith, preserve Product/Content/Accommodation revisions and reuse the existing Eli identity boundary. Published typed listing revisions bind approved supplier identity to the exact target revision; existing receipts and reviews are not rewritten.

**Tech Stack:** Installed Next.js16.3.8/React19.3.0/TypeScript6.0.3, Prisma6.19.3/PostgreSQL, existing Vitest/Playwright. Check installed Next guides before framework changes.

**Spec:** `docs/superpowers/specs/2026-10-25-curated-partners-protected-commerce-design.fa.md` v1.0.0, approved through CPP-DEC-004. This is package A of A→B→C; B/C are separate plans, not dropped requirements.

## Global Constraints

- Preserve current worktree, owner preview DB and all existing histories; additive migrations, no seed/reset, no external provider/payment/push/merge/DNS/production actions.
- One applicant account owns one partner in this first version; multiple channels allowed. Proposed names below may be refined only with ledgered compatible decisions.
- Final partner/listing approval only configured active Eli identity; Admin/Super Admin cannot substitute. Published profile edits require new approval. Missing Eli identity fails closed, not seeded from contact email.
- Supplier cannot publish, increase saleable stock or change live price directly; operational decrease/unavailability and submission updates are versioned.
- Cooperation approval, product evaluation/badge and performance ranking remain separate; request for assessment never grants a badge.
- Draft/private attachments/addresses never enter public DTOs, search, logs or cache. Unknown real sample-delivery/contact instructions remain unconfigured, never invented.
- Existing unmapped content/receipts stay readable, without invented partner attribution; new protected purchases require mapped approved supply and package B. Legacy endpoints must not bypass that requirement.
- English-ready copy/fields must not hardcode a second business model; English complete by end of first post-launch month remains in master checklist.

## Review Focus

- An approval on revision N must not publish revision N+1 or a different supplier/target; Task3 transactional integration owns this.
- A seller or general admin must not acquire Eli approval or access another partner's documents/order metadata; Tasks1/2/4 own IDOR/role tests.
- Withdrawal/suspension while caches are warm must immediately block new public supply/purchases without erasing paid receipts; Task5 owns live-reader tests.
- A forged MIME, traversal filename, redirected private storage path or guessed attachment ID must not expose executable/private files; Task2 owns hostile fixtures.
- A protected product must not be sold through the old checkout or attributed retroactively to an unrelated historical partner; Tasks3/5 own legacy boundary tests.

## File and Interface Map

- Create `src/modules/partners/domain/{types,validation,workflow,authorization}.ts`: inputs, states, permissions; matching unit tests.
- Create `src/modules/partners/application/{service,form-state}.ts`: actor-aware commands and safe form errors.
- Create `src/modules/partners/infrastructure/{repository,attachments,published,publication}.ts`: transactional writes, private storage boundary, bounded public queries and publication hooks.
- Modify `prisma/schema.prisma`; create next ordered additive migrations for partner identities/submissions/coordination/listings and actual target FKs. Never rename applied migrations.
- Modify target publication/reader boundaries in products/content/accommodations/search/commerce deliberately; list exact affected functions before their task edits.
- Create routes under `src/app/fa/partners/`, `account/partner/`, `admin/partners/`, `admin/partner-submissions/`; reuse existing forms and storefront identities.
- Tests: `tests/integration/partners-{requests,publication,privacy}.test.ts`, `tests/e2e/partners.spec.ts`, owner guide/report in docs.

## Task 1: Persist partner requests with real ownership and workflow

**Files:** schema/migration; domain types/validation/workflow/authorization; application service; repository; `tests/integration/partners-requests.test.ts`.

**Interfaces:** `PartnerActor={userId:string}` loaded/validated from DB, not client roles. Service methods `saveApplication(actor,id|null,expectedVersion,input,requestKey)`, `submitApplication`, `requestChanges`, `decideApplicationByEli`, `readOwnApplication`, `listOwnApplications`. Bounded lists default24, cap100. Revision and audit append atomically.

- [ ] Write unit tests: supported channels and typed goods/service fields; one owner/partner; valid transitions; caller cannot supply approval/state/owner; expectedVersion conflicts; unknown/duplicate fields rejected. `SUBMITTED→IN_REVIEW→READY_FOR_ELI→APPROVED/REJECTED`, corrections create a new submission revision.
- [ ] Run `npx vitest run src/modules/partners/domain` and observe missing behavior fail, not a test typo.
- [ ] Implement PartnerProfile/Revision/Channel, PartnerSubmission/Revision/ReviewEvent and typed FK relationships; unique owner mapping, required actor, exactly-one subtype and version bounds. Reuse active-account/Eli identity checks inside every transaction.
- [ ] Write real PG tests: owner A/B isolation, deleted account, generic Admin/Super Admin cannot approve, configured Eli can approve only reviewed current revision, identical requestKey returns same result, changed payload conflicts and concurrent decision has one winner.
- [ ] Run focused integration on disposable PG, full unit/lint/typecheck; commit only tested scope and record migration identity. Owner DB is not test fixture.

## Task 2: Private evidence and real assessment coordination

**Files:** `partners/infrastructure/attachments.ts`, domain attachment validation and coordination service/repository; `tests/integration/partners-privacy.test.ts`.

**Interfaces:** `PrivatePartnerEvidenceStore.put/read/remove` accepts server-created IDs; no public caller URL. `AssessmentRequest` records goods/service mode and requested/contact/arranged/received-or-confirmed/review/completed/declined states. `assessmentInstructions(actor,requestId)` only returns configured approved instructions for the authorized stage.

- [ ] Write tests before implementation: owner/staff scope, active account, file limit10MB/count10, MIME/body mismatch, SVG/HTML/path traversal/guessed ID, private-only delivery, no public cache, no log payload. A test-local scanner/storage succeeds explicitly; missing real safe storage/scanner fails closed.
- [ ] Run unit/focused tests RED; implement private attachment metadata, quarantined→cleared lifecycle, authenticated streaming, safe filenames, PDF attachment+nosniff and bounded upload/read. Do not register a public directory for documents.
- [ ] Add tests that selecting assessment does not publish an evaluation/badge or claim sample received; service assessment has no compulsory postal shipment. No configured address returns an honest coordination-required state, never home address/fake destination.
- [ ] Implement coordination commands with expectedVersion/audit and authorized private instructions; integrate privacy export/deletion scope and documented retention holds without deleting financial records.
- [ ] Verify real PG/private-route tests plus full units/lint/typecheck; commit. Do not claim upload production-ready without actual safe storage configuration.

## Task 3: Eli-approved profile and typed supply publication

**Files:** partner publication/published repository, target repositories Product/Content/Accommodation, schema listing migration; `tests/integration/partners-publication.test.ts`.

**Interfaces:** `prepareListing(actor,partnerId,targetRevision,expectedVersion)`, `approveListingByEli`, `publishApprovedListing`, `suspendPartner`, `readPartnerPublic(slug)`, `readPartnerListings(slug,channel,page)`, `canSellPartnerListing(targetId,revisionId)`; public profile and listing projections contain only approved fields.

- [ ] Write RED tests: approval cannot publish another target revision; changing supplier/price/media/target invalidates approval; one typed target FK and one current partner/Product ID; a supplier cannot call generic product publish to bypass Eli.
- [ ] Implement immutable listing revision with concrete ProductRevision/ContentRevision(tours)/AccommodationRevision FK and exactly-one target constraint. Publication and target pointer consistency occur in one transaction with deterministic locks.
- [ ] Write and run RED tests for profile edits preserving old public snapshot until approval, verified sample/evaluation separation, negative targets and expired/revoked approval. Implement the approved transitions and publication hook only after failures are observed.
- [ ] Verify existing ProductEditorial and review policies unchanged; legacy content receives no automatic partner/Eli claim. Add integration assertions on old receipts/snapshots remaining byte-for-byte unchanged.
- [ ] Full unit, focused integration and lint/types; commit with documented transition contracts consumed by B/C.

## Task 4: Complete applicant, admin/Eli and public interfaces

**Files:** new partners/account/admin route families; `src/components/partners/` components; existing storefront entry links; `tests/e2e/partners.spec.ts`.

**Interfaces:** use Task1–3 services from authenticated server actions. Forms carry version/requestKey, never actor role/owner/approved state. Links preselect a valid channel only; server revalidates. Header/contact source uses owner-approved shared settings.

- [ ] Write component/action tests for required field errors, private draft save/submit/retry, denied other-owner access, separate Eli approve controls and failure without Eli configuration; run RED.
- [ ] Build `/fa/partners/apply`, `/fa/account/partner`, `/fa/partners/[slug]`, `/fa/admin/partners`, `/fa/admin/partner-submissions/[id]`; show correct source/type and stage, revision conflict recovery, private attachments/coordination, real published profile/listings. No fabricated provider statistics or fake payouts.
- [ ] Add cooperation CTA in travel-shop, souvenirs, jeweli, tours and stays using existing page identity/components. Preserve homepage colors and existing approved hero/header behavior; no global redesign.
- [ ] E2E on isolated port3001/output: applicant submits→Admin requests correction→applicant corrects→Eli approves→publication visible; applicant B cannot read A; generic Admin cannot replace Eli; assessment request creates no badge. Test goods and service subtype, keyboard/mobile/no overflow, empty/error states.
- [ ] Run focused/full relevant checks; record screenshots from current artifact and commit. Missing actual Eli account mapping is an operational prerequisite reported honestly, never silently assign the contact email as Admin/Eli.

## Task 5: Catalog/search/checkout revocation and legacy compatibility

**Files:** partner public/availability guards; products catalog/detail, accommodations/tours readers, search projection/live visibility, public epochs, commerce eligibility/checkout; integration regression files.

**Interfaces:** public supplier/listing visibility from Task3 must be applied consistently before SQL pagination/count. `protectedSupplySnapshot` is read-only; its purchase-enabled state requires B workflow+approved policy, not merely a visible card.

- [ ] RED tests on warm cache: suspend/withdraw, draft price/category changes, guessed detail URL, generic publish, direct old checkout and new protected listing; public bodies/counts and add-to-cart agree, paid old receipts remain readable.
- [ ] Implement transactional projection/epoch updates and live read checks, not delayed TTL-only access revocation. Bound partner public lists/counts and index FK/order predicates; no private documents/contact/bank fields in search or cache.
- [ ] Prevent old checkout from accepting protected listings without the new order policy. Keep old local/test contracts available for unmapped legacy fixtures; production sales cannot use legacy fallback to bypass new supplier controls.
- [ ] Test privacy deletion/suspension/order access, source hooks rollback, no new fake partner attribution and preserved original row fingerprints in migration fixtures.
- [ ] Full unit/integration/restore, lint/types and related E2E; commit and report any real gaps without calling package B complete.

## Task 6: Local rollout, guide and independent completion review

**Files:** owner guide, Persian implementation report, master checklist and evidence under ignored `.local/`; only tested migrations/approved source.

- [ ] Run clean/source-controlled gate: unit, all relevant real PG integration, restore, lint/typecheck, production staging build, isolated E2E including old storefront/contact behavior. Review no secrets/runtime artifacts enter Git.
- [ ] Before each affected document/source edit list targets; before preview migration verify exact DB and backup, then migrate without seed/reset and verify original fingerprints. If an unavailable safe prerequisite prevents deployment, retain code and report the exact limitation.
- [ ] Verify public/account/admin paths against actual local server and preserve its data; no false bank transfer, test result, ranking or assessment claim.
- [ ] Dispatch one independent whole-package review at the end under executing-plans; fix Important/Critical test-first, defer/report Minor, rerun suites. No implementer subagents unless separately authorized.
- [ ] Document local commits, partner workflow, actual Eli mapping requirement, evidence settings and rollback-compatible migrations. Tick only accepted PARTNER items; B/C and English deadline remain tracked. No push/merge/release.

## Self-review and handoff

Coverage: A requirements map to Tasks1–5; all five review-focus classes have explicit tests. B consumes immutable partner/listing snapshots and permission boundaries, not a duplicate supplier model. C consumes stable partner IDs and source attribution. Open financial numbers/rank weights do not block A and are not quietly chosen. Local email addition is independent and is not permission to send email or assign Eli's identity.

Proposed execution method: continue inline, each task RED→GREEN and local commit, one final independent review. This preserves the user's previously chosen method. Package B plan follows A, package C follows their required interfaces; review these plans together before implementation.
