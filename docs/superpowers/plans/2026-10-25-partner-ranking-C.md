# Partner Performance and Top Providers — Package C Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans, inline task-by-task. Owner review required before implementation; execute after A and the necessary B attribution contracts. No fake sales/verified-service events to fill sections.

**Goal:** Implement explainable provider performance and top-provider sections using real approved identities, versioned criteria and evidence-appropriate comparison groups.

**Architecture:** Keep ProductRating, ServiceReview and Eli ProductEditorial distinct. Add partner-attributed performance events, versioned ranking policies and reproducible snapshots; use bounded public read repositories. Commercial activation of a scoring formula requires owner/Eli-approved values.

**Tech Stack:** Current TypeScript/Prisma/PostgreSQL, Next.js components, existing Vitest/Playwright.

**Spec:** `docs/superpowers/specs/2026-10-25-curated-partners-protected-commerce-design.fa.md` v1.0.0; consumes partner IDs and immutable listing/order attribution from A/B.

## Global Constraints

- No policy weights/minimum samples/period/financial qualification silently approved. Test-only scoring fixtures cannot become an active public policy.
- Product/service customer rating, Eli evaluation/badge, sales volume, operational performance and sponsored placement remain separately labelled.
- Unverified ServiceReview is not a verified booking, sale, stay or dispatch. Hotels/agencies/stores use comparable evidence/criteria cohorts, not a universal raw score.
- Product supplier reassignment cannot move historical sales/reviews to new supplier. Hidden/deleted-user reviews and resolved dispute corrections affect source eligibility.
- Private financial/customer/evidence records never enter public ranking DTO/cache/search. No record fabrication, resets, production payment, push/merge or launch.

## Review Focus

- Tiny samples, zero denominators or different activity cohorts must not produce a misleading winner; Task2 owns eligibility/ordering tests.
- Partner reassignment, refunded delivered purchases and user-review moderation must retain the right historical source and approved RRR policy; Task1 owns provenance tests.
- A stale snapshot after suspension, policy withdrawal or deleted review must not remain publicly ranked; Tasks2/3 own live-check/invalidation tests.
- Unverified service reports or self-declared sales must not become verified performance/early-payout entitlement; Tasks1/3 own negative-source tests.
- Sponsored placement or Eli assessment cannot secretly inflate computed partner quality; Tasks2/3 own separate-projection tests.

## File and Interface Map

- Create `src/modules/partners/performance/{types,sources,policy,score,snapshot,public}.ts` with unit tests; bounded repository/workers under partners infrastructure.
- Add additive schema/migrations for policy revisions and ranking snapshots/source cutoff, unique source-event identity and partner/cohort/window indexes; preserve review tables.
- Create `src/components/partners/top-providers.tsx`; modify approved partner profile and travel-shop/souvenirs/tours/stays public pages. Jeweli uses its appropriate channel without changing current public-product-review policy.
- Tests: `tests/integration/partner-performance.test.ts`, `tests/e2e/partner-performance.spec.ts`; Persian interpretation/operations report.

## Task 1: Verified and unverified performance sources

**Interfaces:** `readPartnerPerformanceFacts(partnerId,cohort,cutoff)` returns provenance-tagged counts/rates/evidence status; source IDs refer to immutable order/listing/user-review snapshots. No mutable client totals.

- [ ] RED tests for real delivered transactions vs claimed sales, cancelled/unfulfilled/replayed events, seller-responsibility dispute evidence, delivered+refunded reviews remaining under RRR decisions, supplier changes and removed reviewer visibility.
- [ ] Implement bounded source queries/keyset batches and unique event attribution using A/B contracts. Services without booking records expose only clearly unverified review statistics and genuine existing Eli assessment, not fabricated operational rates.
- [ ] Verify source/sample totals on real PG, rollback/retry/owner deletion/moderation and no cross-partner attribution; full units/lint/types, commit.

## Task 2: Versioned ranking policy and reproducible snapshots

**Interfaces:** `RankingPolicyRevision` DRAFT/APPROVED/ACTIVE with owner/Eli approval evidence, criteria/weights/window/minimumData/cohort/ties/volume treatment; `computePartnerRanking(facts,policy)` returns score or insufficient-data reasons; `rebuildRanking(scope,cutoff)` is bounded, repeatable and records exact source version/cutoff.

- [ ] RED table tests with hand-derived test-only policy: zero/missing denominator, minimum-data boundary, tied scores, different cohorts, extreme popularity, disputed/withdrawn facts and weighted score math. Volume cannot automatically substitute for quality; no active policy yields unranked, not a default algorithm.
- [ ] Implement policy validation (unique active criteria, valid weights/ranges and total), pure deterministic scoring and snapshot constraints. Explain all components used; do not copy exact old product-rating sort as supplier ranking.
- [ ] Add RED PG tests for idempotent rebuild and source corrections, policy version changes, reproducibility and bounded ranking before pagination; implement atomic published snapshot replacement and epoch updates. Do not keep known revoked eligibility visible until TTL.
- [ ] Full units/PG/lint/types; commit. Real public scoring remains disabled until numerical policy is explicitly approved; report this open gate, not a completed public-ranking claim.

## Task 3: Provider profiles and honest top-provider sections

**Interfaces:** `readTopProviders(channel,cohort,page,limit=6)` returns only current eligible published partners with policy/time/count/evidence labels; distinct accepted-partner discovery fallback is not titled top-ranked. No response exposes private financial amounts by default.

- [ ] RED component/action tests for no policy, insufficient samples, suspended supplier, unverified service facts, hidden/deleted reviews and fake early-payout eligibility; current Eli badge/media remains separate from computed rank.
- [ ] Add top-provider sections to equipment, souvenirs, tours/stays and the appropriate Jeweli provider area, with profile links, honest empty states, sample/period/criterion explanation and scoped sorting/filtering. Do not recolor home sections or falsely label editorial ads as computed winners.
- [ ] PG/E2E checks: eligible supplier appears, genuine adverse/corrected evidence updates, suspension immediately removes from public top list, unrelated partner remains, unpublished data never leaks; mobile/keyboard and valid back-links.
- [ ] Unit/PG/lint/types and related E2E green; commit.

## Task 4: Final evidence and deployment-safe operation

- [ ] Full unit/integration/restore/lint/typecheck, production build, A/B/C E2E regression; preserve owner DB before additive local migrations and compare original fingerprints. Never backfill invented provider sales.
- [ ] Add a bounded rebuild/reconciliation CLI with explicit DB/origin/scope, owner guide explaining low data/unverified services, and Persian evidence report with formula activation status and limits.
- [ ] One independent whole-package review under inline workflow; fix Important/Critical test-first, report deferred Minor; record local commits and accepted PARTNER-07/08/10 items without claiming provider/financial go-live.
- [ ] Reconcile all A/B/C master checklist statuses and English month-one deadline. List remaining commercial/legal/provider settings, first-user launch gates and owners; no readiness bypass or Frozen declaration.

## Self-review and handoff

Every ranking source is attributable and evidence-labelled, every review-focus input has a task/test, and active policy is separate from code. A/B/C are one coordinated product direction but independently testable deliverables. The current request authorizes planning/implementation locally after review, not real public scores with unapproved parameters, money movement or external release.
