# TRAVELI Tours & Events — delivery v0.1.0

Date: 2026-10-19. Initial website scope approved by owner; Native plan execution approved. Status: implemented and locally verified after the independent review fix pass. No production launch or Frozen claim.

## Delivered scope and affected documents

Approved design: `docs/superpowers/specs/2026-10-19-tours-events-design.md`; plan: `docs/superpowers/plans/2026-10-19-tours-events.md`; comparison: `docs/implementation/sitemap-gap-assessment-2026-10-19.md`.

Original source DOCX files remain unchanged. This delivery log records only tour/event work, not completion of the rest of the sitemap.

- `/fa/tours`: full-width conceptual hero; nature/domestic/international/festival-event categories; search; independent upcoming/active/completed/undated/cancelled sections and pagination.
- Existing detail URLs preserved; schedules, destination, organizer/contact, conditions, related eligible published Experiences; truthful undated legacy fallback.
- `/fa/admin/tours`, detail editor and authenticated draft preview: controlled forms, repeatable schedule rows, Experience choices, versioned edits, review/approval/publication/withdrawal.
- Additive migration `202610190001_tours_events`: nullable Content draft/live tour JSON and immutable ContentRevision snapshot. No separate competing editorial Tour source.
- Snapshot-only public projections; transaction-local validation, optimistic concurrency, audit and revalidation. No draft date/title leak; actual HTTP404 after archive.
- Dedicated header dropdown, footer entry, admin dashboard/navigation and homepage section. Homepage order: equipment → souvenirs → gallery → tours/events → stays → Jeweli. Stays remains immediately before Jeweli.
- Existing generic CMS now directs tour editors to the dedicated manager before input; its creation form is news-only. Existing tour IDs remain accessible through redirects.
- No booking payments, inventory holds, traveler data, invented prices/capacities/ratings or external vendor dependency.

## Verification evidence

All paths below are worktree-relative. Logs are local development artifacts, not production telemetry.

| Check | Evidence / result |
|---|---|
| Baseline | `.local/tours-baseline.log`: 318/318 units |
| Domain RED→GREEN | `tours-domain-red.log`, `tours-domain-green.log`; new contracts initially absent, 25 tests green; contract bypass regression failed true vs false then passed |
| Public/form behavior | `tours-ui-red.log`, `tours-units.log`; SEO and form modules absent then green |
| Entry points RED→GREEN | `tours-entry-red.log`, `tours-nav-red.log`; home-order and dedicated menu regressions failed before integration |
| Request-clock regression | `tours-clock-red.log` incorrectly future instead of completed; injected request clock green in `tours-clock-green.log` |
| Initial publication | `tours-publication-green.log`: 12 PostgreSQL content/tour/narrative/search tests passed |
| Initial full integration | `tours-full-integration.log`: 90/90, exit0; catalog-provisioning worker teardown timeout warning retained. Post-review run uses one worker to reduce contention |
| Independent final review | Read-only fresh-context reviewer `tours_final_review`; two Important findings, zero Critical, one Minor. Fixes below; no re-review substituted for regression evidence |
| CMS loss regression | `tours-cms-red.log` missing upfront manager gateway; `tours-cms-green.log` passed after removing generic tour option |
| Parent-lock race | `tours-lock-red.log`: actual PostgreSQL Experience republish interleaved immediately before actual lock query; promise incorrectly resolved. Fix re-reads parent IDs after locks and returns CONFLICT for any newly used parent outside lock set |
| Post-review units | `tours-reviewed-unit.log`: 359/359, exit0 |
| Final integration | `tours-delivery-integration.log`: 92/92, exit0, one worker; includes parent-replacement regression GREEN and real concurrent-edit test (one winner, exactly one added revision/audit). No worker teardown warning on this final run |
| Final lint/types/build | `tours-reviewed-lint.log`, `tours-delivery-types.log`, `tours-reviewed-build.log`: all exit0. Build uses non-secret build-only configuration, no deployment |

## Actual browser QA

Chrome, disposable local preview on port3000. The original owner database was not migrated, reset or used for QA.

- Guest manager access redirected to login. Guest draft-preview request followed login. Existing disposable admin seed used.
- Created and published a QA Journey and Experience through their normal UI, then a clearly labelled non-real QA tour. No real trip, person, booking or payment was created.
- Invalid end-before-start date rejected and entered fields retained.
- Repeatable schedule rows saved with future/past/cancelled dates. Tour Draft1 → InternalReview2 → Approved3 → Published4.
- Filtered nature listing showed the tour in upcoming, completed and cancelled sections with the matching dates; detail showed real saved conditions and eligible Experience link.
- Draft5 changed title and future year to2028. Public reload retained approved title and2027 date, draftLeak=false. Protected preview showed the saved draft title and2028 date.
- Archive6 removed the public tour; direct request returned HTTP404. Unknown and pre-publication detail requests also returned404.
- All three QA records were recoverably archived, not deleted: Journey `cmvez3ekj0002lwdkfq12pdyp`, Experience `cmvez80ih000nlwdkb97ztfoq`, tour `cmvez9ibx0019lwdki8wienkt`. The seed legacy sample remains explicitly test-only.
- Menu opens; Escape closes and restores trigger focus. Mobile dropdown shows the four valid categories.
- Responsive widths390,768,1280,1440 inspected. New group initially caused1368 overflow (utilities left−22.9); scoped gap/font adjustment resolved tested widths. At1440 home logo/header centers both712.5; exact section order checked in rendered DOM.
- Screenshots: `.local/tours-desktop.png` (1440 public hero), `.local/tours-mobile.png` (390). Widths768/1280 have DOM viewport/overflow measurements, not separately saved screenshots. Later attempts to leave a fresh final browser tab open lost debugger attachment; earlier browser evidence and screenshots remain valid. Formal exhaustive accessibility audit, the separate project browser-regression suite and measured production CWV are not claimed as run.

## Review findings, decisions and limitations

Important fixes: parent replacement during lock discovery; generic CMS unsaved input loss. Both have explicit RED→GREEN regressions. The final 92-test database run and 359-unit run include the fixes.

An intermediate helper invocation failed before test discovery because the native PostgreSQL path was not passed through that shell. The environment was corrected; the complete final run applied migrations and passed all92 tests. No owner data was reset. The earlier worker teardown warning remains disclosed above but was not reproduced in the final single-worker run.

Deferred Minor: whitespace-heavy raw `q` can exceed200 characters while the trimmed query is within200 or empty; query remains safely validated/parameterized and no data exposure was found. Raw-length enforcement remains open; do not claim it is enforced.

Execution rulings (not new product-owner decisions):

1. PublicTour type located in domain/types to avoid infrastructure→domain dependency. Cost if wrong: type-only relocation.
2. Existing labelled conceptual desert image reused. Cost if wrong: replace the illustrative asset.
3. Home section consumes already-fetched canonical published Content rather than duplicate database read. Cost if wrong: adjust component input.
4. Existing new-tour identifier test fixture supplies required structured draft; persisted legacy offers remain supported. Cost if wrong: adjust fixture, not weaken validation.
5. Pre-existing unrelated owner UI excluded from the tour review and preserved. Cost if wrong: separately review that UI.
6. Booking/payment/capacity/deployment remain outside approved initial scope. Cost if wrong: explicitly approved additional slice; no production-readiness inference.
7. Visual/accessibility claims rely on actual executor browser checks, not static reviewer inference. Cost if wrong: focused additional accessibility audit.
8. Keep saved screenshots390/1440 plus DOM overflow checks768/1280 rather than claim four saved screenshots after browser attachment failed. Cost if wrong: recapture intermediate responsive views when the browser connection is available.

No new dependencies installed. No merge, push or deployment performed. New module/routes/migration/tests are locally committed. Home/header/footer integration overlaps earlier uncommitted owner UI and is intentionally not swept into unrelated commits; preserve those changes when integrating the branch.

## Change log

- v0.1.0 / 2026-10-19: approved tour/event discovery and management implemented; source compatibility and browser QA recorded; independent review findings reproduced and corrected; final 359 units, 92 PostgreSQL tests, lint, typecheck and production build passed locally.
