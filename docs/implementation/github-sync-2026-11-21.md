# GitHub synchronization — 2026-11-21

## Scope and preserved history

The canonical repository is sepehraryamanict-dot/traveliwebsite; main is the default branch. At inspection, main was 2fd681e; PR #1 was open at e06b018 and PR #2 was open at 657455d. The active local worktree was one committed scope-audit change ahead of C (fe41bbe), plus uncommitted application and asset changes.

The initial checkout contained an older subset of gallery/home changes. Both worktrees were copied to private ignored recovery storage before modifications; a complete all-refs Git bundle was verified. Shared gallery categories, migration and image files matched. Differing home files are the newer active implementation; the older variants remain recoverable. No local changes were deleted and the initial checkout was not reset.

## Included work

Preserve the active November changes: home scenes and responsive presentation, gallery categories/exhibition, home-card copy administration and additive migrations, domestic checkout guard and toman display, acceptance notes and intentional runtime/design assets. Dependency manifests and lockfile are unchanged. Add repository setup/review guidance and ignore rules for local configuration, logs, generated output and private recovery files.

## Publication boundary

The new branch is stacked on codex/partner-ranking-C. Review/merge order remains PR #1, PR #2, then this update. No main merge, force push, production deployment, real payment activation or live-database migration is authorized by this change. Secret-pattern and sensitive-path checks supplement manual review; they are not a guarantee that historical content contains no secrets.

## Verification

Fresh checks completed in a disposable source snapshot; see final results below.

## Known follow-up work

- Dependency audit reports 14 affected packages, including a critical Next.js alert. See [dependency assessment](dependency-audit-2026-11-21.md). Preserve versions for this synchronization; the PR remains draft pending remediation and review.
- Category migration preserves existing photos with null categorySlug. The all-items gallery remains available; category links require explicit classification of existing photos and can be empty until then. No owner photo data was backfilled automatically.
- Independent source review found no critical/high application-code issue in the bounded change review. Direct authorization/validation/persistence round-trip coverage for the new admin home-card copy flow remains a test gap; the homepage unit test mocks its loader. Suite success alone does not close that gap.
- Original tracked historical acceptance logs are preserved. Newly generated logs, raw image output, environment files and private recovery material are excluded.

## Verification repairs and review decisions

- The first clean unit run passed 573/574 tests. The accommodation metadata test assumed ambient APP_URL was localhost; the clean runner deliberately uses a build-only HTTPS origin. The test now explicitly stubs its origin and restores the environment afterward. The complete unit rerun passed 574/574; production metadata behavior is unchanged.
- The first full integration run passed 317/318 tests. The ranking snapshot reproducibility test failed while other files wrote to the shared database. All 8 ranking tests passed in an isolated run. The global setup provides a single database to every file and ranking candidate selection spans all published partners, so cross-file fixture writes invalidate reproducibility assumptions. Integration files now use one worker; explicit concurrency exercised inside tests is preserved. A complete rerun is required before publication.
- Normalize extra end-of-file blank lines reported by git diff --check; do not rewrite application logic during synchronization.
- Preserve approved design-source assets under docs/design-assets and runtime images under public; omit raw output/ generations. No individual new asset exceeds GitHub's file-size limit.
- Preserve the established active worktree and its newer home implementation; initial-checkout variants remain in the private recovery snapshot. No checkout reset, force push, owner database change or main merge.
- Keep dependency versions and alert state unchanged; this draft PR preserves work for review, and does not constitute security acceptance.

- First browser batch: 8/9 tests passed. The dashboard test assumed six global definition values, while the existing dashboard now has six cards with two values each. The assertion now verifies the content card's statistic labels and two values, preserving the mobile/navigation checks. No dashboard application code changed; targeted ESLint passed. The full browser sequence is being rerun.

- Browser navigation tests referenced the owner-removed standalone mobile destination shortcut, treated display:contents wrappers as physical boxes, and selected catalog links globally without opening the shop submenu. Update tests to the approved <1200px compact menu, scope catalog navigation to its submenu, and retain all 15 viewport checks for real destination access, keyboard focus, centred branding, non-overlapping desktop controls and no horizontal overflow. Application navigation/design remains unchanged.

- Cart browser coverage still expected the old 7,000,000-rial display, while the verified page correctly showed 700,000 toman. Update that expectation with an explicit unit and align the corresponding physical-checkout display assertions (2,000,000 IRR = 200,000 toman). Seed amounts, persistence, quote calculations and settlement currency remain IRR; no monetary application code was changed by this repair. Repeat the affected browser batch, including its dependent serial test that was skipped after the failed price assertion.

- The previously skipped cart serial test then exposed an older assumption that archiving a narrative disables both Jeweli and travel equipment. The existing eligibility contract and passing retail-eligibility integration test explicitly keep published retail independently buyable while Jeweli remains gated. Browser coverage now checks the blocked Jeweli line and still-editable retail line separately, retaining stock-shortage, removal, export and account-deletion checks. The eligibility implementation is unchanged.

- The same cart scenario next reached the product detail and correctly verified no add-to-cart button, but expected an old standalone seed-description sentence. It now checks the current visible unavailable-product message. This preserves the no-purchase assertion and checks the actual availability state rather than treating a fragment of seed body copy as a separate UI node.

## Continuation on 2026-11-22

After reconnecting the device, browser group 3 was confirmed successful (9 tests). Group 4 had no completion result after disconnection and is rerun, not counted as passed. New owner gear-scene/slideshow source and assets were checkpointed separately and copied into the disposable snapshot. Full unit/lint/type checks and targeted home responsive browser coverage are rerun for that UI delta; unchanged backend integration/restore and unrelated completed browser groups are retained.

- Rechecked remote state on 2026-11-22 using the local owner credential: repository visibility is now Private, main remains 2fd681e, and both existing PR heads/bases remain unchanged and open. No repository visibility setting was changed by synchronization.
- A separate temporary Git index reviewed all 231 changed paths without disturbing staged groups. No generated/private forbidden path or recognized secret-token pattern was found. Two extra EOF blank lines in new documentation were normalized after preserving their originals. New Ely assets were independently reviewed: all nine runtime references resolve; reduced motion, visibility and pause are respected. Owner design variants remain preserved.

- Browser group 4 exposed a runner integration bug: the generic runner selected fixture-specific partner/ranking specs without their prepared Eli accounts. The existing dedicated runners/configurations are now dispatched automatically for normal full runs and explicit spec selections; protected-commerce is routed similarly. Six fixture-routing regressions were observed red, then made green. CI and clean verification already call the shared entry point and inherit the fix. Dedicated test policies/identities stay in disposable databases.

- Narrative keyboard browser coverage attempted to focus an exact-name link inside a closed discovery submenu and timed out. It now focuses/opens the discovery button with Enter, then focuses and activates the real narrative link. Unauthorized draft access, keyboard-only activation, mobile/desktop rendering and overflow assertions remain in the test; navigation application code is unchanged.

- The runner helper has an explicit .d.mts contract; it was updated along with the implementation after TypeScript caught the missing declaration. Final full checks include this fix. Bounded independent review found no important dropped-suite/safety issue. Minor CLI limitation retained: automatic prepared-fixture dispatch supports canonical repository-relative .spec.ts paths; absolute and ./ paths are not normalized, while caller-owned --config/non-file filters retain their prior behavior and fixture responsibility.

- One fresh order-operations run hit its existing 180-second deadline while waiting for a product page to load. The unchanged test then passed in a fresh disposable run (refund case 17.3 seconds). No application behavior, assertion, or per-test deadline was changed to obtain that pass; the initial failure evidence remains private. Treat the observed load-time variability as a local verification limitation.

The final browser batch initially passed 14 cases and exposed two stale UX assumptions: the approved tour scene replaced the former photo banner, and login is now an account utility instead of a primary active navigation item. The UX test now checks all four tour controls within their current section at both original widths and checks active membership navigation on the plans route. Keyboard dismissal, focus restoration, route closure and overflow assertions remain intact. Application behavior was not changed.

A later final-batch run passed the corrected mobile menu but four home cases timed out at page.goto waiting for the full load event despite rendered content. Home UX navigation now waits for DOMContentLoaded; locator assertions still require the actual interactive controls, geometry, keyboard focus and overflow conditions. No timeout was raised and no application code changed. Failed run evidence is retained privately.

After DOM readiness, 15/16 final-batch cases passed; the 1199px compact menu click occurred before hydration and left the panel closed. The existing 15-second condition budget now verifies aria-expanded and retries only while the menu is still closed. All subsequent uniqueness, keyboard, link-target and geometry checks are unchanged.

The new expanded-state check initially reused a locator tied to the old open-menu name; after opening, the accessible name correctly changes to close-menu. The test now uses the stable aria-controls relationship and separately asserts the accessible open name. This test-authoring correction is included in the private failed-run record.

## Final verification results

| Gate | Result | Seconds |
| --- | --- | --- |
| ci | PASS (exit 0) | 182 |
| run db:generate | PASS (exit 0) | 8 |
| run test:integration | PASS (exit 0) | 397 |
| run test:restore | PASS (exit 0) | 309 |
| Browser batch 1 | PASS (exit 0) | 231 |
| Browser batch 2 | PASS (exit 0) | 434 |
| Browser batch 3 | PASS (exit 0) | 452 |
| Browser batch 4 | PASS (exit 0) | 259 |
| run lint | PASS (exit 0) | 30 |
| run typecheck | PASS (exit 0) | 10 |
| test | PASS (exit 0) | 66 |
| Browser batch 5 | PASS (exit 0) | 549 |
| Browser batch 6 | PASS (exit 0) | 318 |
| Browser batch 7 | PASS (exit 0) | 209 |
| run build | PASS (exit 0) | 105 |

Application/configuration/test/runtime-asset source SHA-256: `0d62ab6a4a8584d1349b2cc68e9e8440929417ab3ec52240e00508c2cb4dbb05` (1013 files). Every file in this source set matches the verified snapshot byte-for-byte. Documentation and private evidence are excluded from this source digest. Original initial-checkout file contents were compared to the pre-change snapshot and remain unchanged.

The initial failed unit and integration runs, isolated ranking reproduction and successful reruns are retained privately. Unit suite: 580 tests. Integration suite: 318 tests. No production credentials, owner database contents or raw verification artifacts are included in this PR. The dependency audit still reports 14 affected packages; a green test suite does not resolve those alerts.

## Publication

Verified draft pull request: [https://github.com/sepehraryamanict-dot/traveliwebsite/pull/3](https://github.com/sepehraryamanict-dot/traveliwebsite/pull/3). Branch: `codex/sync-local-2026-11-21`; base: `codex/partner-ranking-C`. The draft preserves the stacked review order and unresolved dependency/security gates. Main and existing PRs remain unchanged.

The monolithic HTTPS push encountered HTTP 408; long REST blob requests also intermittently returned 401 despite working local credentials. Already verified objects were anchored on a temporary transport ref, and remaining objects were uploaded by bounded normal Git pushes. The final source branch retains the exact original local commit IDs and full trees. No force push, new access key, credential configuration change or main update was required. Temporary transport refs carry no source data outside the published history; cleanup is guarded by reachability and remote-head checks.
