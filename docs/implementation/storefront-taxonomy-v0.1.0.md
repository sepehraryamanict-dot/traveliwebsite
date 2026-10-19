# Storefront taxonomy and home navigation — v0.1.0

Date: 2026-10-19. Owner-approved specification and Native execution.
Status: Implementation delivered to the isolated local preview; final acceptance remains open until browser/visual verification. Not merged into the original checkout, not deployed, not Frozen.

## Delivered behavior

- Home desktop: Gallery and Membership moved to the logo's left, before Search, Account, Cart and English; existing centered logo, right disclosures and hero retained. Mobile copies are confined to the collapsed navigation.
- Jeweli product categories: Necklaces, Earrings, Bracelets, Rings, Other. Collections is independent curated membership, not a sixth exclusive product category.
- Travel Shop: Hiking, Camping, Yoga & Sports, Water Sports, Gadgets & Tools; all 21 requested children provisioned, including separate gaiters and trekking poles. No invented yoga/gadget subgroups.
- Root filters include published products in their children; child filters are exact. Unknown categories display an invalid-filter state. Draft product recategorization does not affect public results.
- Existing product IDs, published snapshots, links and legacy backpacking assignments retained. Legacy categories remain selectable without becoming a sixth main root. Souvenir taxonomy unchanged.
- Collections: ordered cross-category product membership, Admin/Super Admin manager, draft/edit/preview/review/approve/publish/archive workflow, immutable revisions, optimistic concurrency, transaction locks, auditing, public list/detail, publication-bound cover endpoint and sitemap entries.
- Collection pages resolve current published products only; unpublishing a member removes it from public collections. Empty public states do not fabricate stock or content. No sample collection was added to the preview.

## Affected sources and versions

The approved design is `docs/superpowers/specs/2026-10-19-storefront-taxonomy-design.md`; execution plan is `docs/superpowers/plans/2026-10-19-storefront-taxonomy.md`.

Implementation baseline ca2724d. Main commits: 28cf03c (home header), 3b05bbd (category hierarchy/filtering), 58e1c04 (collection aggregate/projection), 6c951f6 (public/admin routes). A subsequent reviewed fix commit covers revoked-cover archival, fractional responsive breakpoint and persisted navigation.

Changed areas: navigation components/home CSS; storefront CSS; product taxonomy/provisioning/query/validation/admin form; additive Prisma schema/migration; collection domain/service/repository/projection/form/admin/public routes/cover endpoint; Jeweli/Travel Shop server layouts; sitemap and related tests. The pending `local-integration-2026-10-19.md` edit was preserved and excluded from feature commits.

## Database and rollout evidence

Migration: `prisma/migrations/202610190002_storefront_taxonomy/migration.sql`. Additive nullable category parent/order, same-storefront FK/self-parent CHECK, collection/member/revision tables and owning-revision FK. Cycles/two-level depth are checked transactionally by the audited provisioning service, not falsely represented as complete DB depth constraints.

On the positively identified disposable preview database only:

1. `node node_modules/tsx/dist/cli.mjs scripts/check-storefront-taxonomy.ts` — no collisions against draft or published Jeweli product slug `collections`.
2. `npm run db:migrate` — no pending migrations after the fresh disposable preview startup applied all 17 migrations.
3. `npm run catalog:categories -- --approved-storefronts` — 31 configured, 0 changed (already provisioned by disposable startup).

The original/owner database was not accessed or migrated. Before any eventual rollout to another target, run the preflight against that target before enabling the new route. A collision requires an owner-approved URL compatibility decision; never rename or reclassify existing products silently. Keep existing four-field JSON provisioning supported. Omitted parent/order fields preserve existing values.

## Verification evidence

Logs are in the worktree's ignored `.local` directory; they are evidence from this run, not packaged production telemetry.

| Check | Evidence |
| --- | --- |
| Header regression | Failing home-left assertion observed, then 360 unit tests passed |
| Category persistence | Missing field/schema assertions failed first; scoped migration/provision tests passed |
| Parent/child filtering | Exact-root implementation failed real DB regression; descendant matching passed |
| Collection core | Domain/action/view tests failed before implementation; scoped 21 DB tests passed |
| Complete DB suite before review fixes | 102 tests / 24 files passed; `.local/taxonomy-final-db-retry.log` |
| Populated migration | `taxonomy-upgrade.test.ts` applies the actual migration to an isolated populated legacy schema and asserts preserved product/category/snapshot data; transaction rolls back the disposable schema |
| Latest unit suite after review fixes | 377 tests / 103 files passed; `.local/taxonomy-reviewed-unit.log` |
| Latest complete DB suite after review fixes | 104 tests / 24 files passed; `.local/taxonomy-reviewed-db.log`, including the controlled archive/publication lock interleaving and revoked-cover archival regression |
| Latest typecheck and lint after review fixes | Exit 0; `.local/taxonomy-reviewed-type.log`, `.local/taxonomy-reviewed-lint.log` |
| Latest production build after review fixes | BUILD_EXIT=0; `.local/taxonomy-reviewed-build.log`, including the new storefront layouts |
| TypeScript/lint before review fixes | Passed; subsequent final rerun recorded below |
| Production build before review fixes | Exit 0 with explicit local build-only auth/DB settings; `.local/taxonomy-build-configured.log`; subsequent final rerun recorded below |
| HTTP preview | Home, Jeweli, Collections, Travel Shop, five main Travel Shop filters, gaiters and legacy backpacking all returned 200 |
| Empty Collections | HTTP response contains the honest unpublished-collections empty state |
| Final HTTP error/empty handling | Unknown category returns 200 with explicit invalid-filter feedback; missing collection and unknown cover return 404; home/Jeweli/Collections/root and child filters return 200 after the fix pass |
| Browser/visual/interaction QA | NOT EXECUTED: CUA acquisition of the existing in-app tab was denied by browser security policy. No alternate browser/CLI/CDP workaround attempted. No new screenshots claimed. |

Initial restricted PostgreSQL startup failed; elevated isolated tests succeeded. One full-suite seed timed out while build activity was running; the sequential retry passed. Initial production build lacked AUTH_SECRET and failed; it was rerun with explicit local-only configuration and passed. A lint immutability error was corrected without mutating props. These failures were not counted as passes.

## Independent review and fix pass

Independent read-only review of ca2724d..6c951f6 found no Critical and three Important issues:

1. Private/revoked cover blocked archival. Real DB regression reproduced INVALID_MEDIA. Fix skips publication eligibility checks only for explicit withdrawal; authorization, CAS, archival revision and audit remain.
2. Fractional widths between 1320 and 1321 could expose duplicate links. CSS now hides mobile copies by default and enables them only inside max-width 1320. Static correction reviewed; actual fractional-viewport/accessibility verification remains open because browser access is blocked.
3. Static menu hierarchy diverged from operator-edited persisted taxonomy. Server storefront layouts now provide persisted categories to the header, using the same relationships/names/order as filtering. Root/legacy policy retained; unrelated home/auth pages do not acquire a database dependency. Rendering regression observed failing then passing.

Additional tests cover guarded preview/editor access, nonpositive versions, internal diagnostic sanitization and a controlled PostgreSQL product-archive/publication lock interleaving. Final evidence and fix commit are recorded in the change log below; no second reviewer was substituted for the fix tests.

## Open acceptance items and deferred minors

- Browser verification at 390/1320/1321/1440 and fractional CSS viewport widths, keyboard/focus behavior, mobile ordering, touch disclosures and rendered header centering remain unverified. Authored browser tests are not claimed as executed.
- Minor: draft preview omits the selected collection cover; a revoked public cover currently produces a denied image request rather than the planned visual fallback. Endpoint eligibility still prevents private media disclosure.
- Minor: hidden Travel Shop hero aside retains camping/backpacking wording; the visible selection guide was updated.
- High-volume catalog performance/load behavior is not measured; collection detail currently resolves the published Jeweli catalog before selecting members.
- Existing locked-dependency advisories reported earlier in the project were not fixed or re-audited by this feature. No production-readiness claim follows from successful local tests.

## Execution rulings and limits

- Collection tables were defined with the category migration so an applied migration need not be rewritten; cost: temporarily unused additive tables before collection implementation.
- Category and consumer verification/commit were grouped to avoid committing the shared DB regression in a failing state; cost: a larger review range.
- Public projection was implemented with collection persistence because publication isolation is its observable boundary; cost: a larger review range.
- Browser policy is respected and visual acceptance stays open; cost: responsive/accessibility issues can remain undiscovered.
- No owner deployment/collision/readiness claim; target preflight remains mandatory; cost if skipped: a reserved legacy URL can conflict.
- Existing Admin/Super Admin policy retained, not a new two-person gate; cost: a stronger future policy needs separate approval/implementation.
- Checkout/account/pricing/stock/tours/stays received regression coverage only, not unrelated changes or a broad security audit; cost: inherited defects outside touched boundaries can remain.
- Inherited all-category redirect and sample-only media provider remain unchanged; cost: existing provider limitations persist.
- No production load claim; cost: high-volume catalogs may need a targeted batch projection.
- Compressed source formatting retained instead of broad reformats; cost: higher maintenance/review effort.

## Local entry points

- Home: http://127.0.0.1:3000/fa
- Jeweli: http://127.0.0.1:3000/fa/jeweli
- Collections: http://127.0.0.1:3000/fa/jeweli/collections
- Travel Shop: http://127.0.0.1:3000/fa/travel-shop
- Collection management (local admin authentication required): http://127.0.0.1:3000/fa/admin/collections

Preview runs from the isolated source checkout, branch `codex/home-navigation-redesign`; original checkout remains on the previously integrated code. Nothing was pushed externally or merged by this execution.

## Change log

- 2026-10-19 / v0.1.0: Owner-approved implementation, additive schema, category/collection/admin/public functionality and evidence recorded. Independent review fixes verified with 377 unit and 104 DB tests; typecheck/lint passed. Final build recheck is recorded in the final evidence note below. Browser acceptance explicitly open.

Final evidence note: reviewed production build exited 0; final HTTP smoke checks exited 0 after the fix pass. All source changes are retained in the isolated worktree; the original checkout was not merged. Browser acceptance and the two explicitly deferred minor items above remain open. This document does not certify production readiness or completion of the earlier project-wide document audit.
