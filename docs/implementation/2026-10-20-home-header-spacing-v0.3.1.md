# Home header spacing correction v0.3.1

Date: 2026-10-20. Status: implemented; visual verification outstanding.

## Evidence

Owner screenshot `Screenshot 2026-10-20 201249.png` rejects the previous masthead delivery: right menu items are crowded and left navigation/services are disconnected across rows. The prior unit/build checks did not establish acceptable visual spacing. This report supersedes any implication of visual acceptance in v0.3.0, not its historical test results.

## Changes

- `src/components/navigation/public-navigation.tsx`: Home secondary menus and the single services landmark share a left-wing container. Non-Home service placement, link targets and disclosure behavior are unchanged.
- `src/app/navigation-layout.css`: right items distribute across their grid track with minimum 12px gaps (18px at wide desktop); left menus distribute with minimum 10px gaps and a 16px separation from services. Both desktop wings align in row 1. At widths below 1200px, primary navigation collapses and the left wing stacks intentionally. At widths up to 850px, display:contents places services back in their explicit mobile grid slot while hiding desktop secondary navigation.
- Logo crest, tagline and hero copy/actions were not changed.
- `public-navigation.test.ts`: structural grouping regression observed failing (1 failed/13 passed), then passing (14/14). This proves grouping and non-duplication, not rendered geometry.
- `tests/e2e/destinations.spec.ts`: authored assertions for menu gaps, utility alignment and non-overlap, including 1366px and 1920px; NOT executed because prior browser-execution restriction remains binding.

## Verification

- Fresh full unit suite: 431/431 passed, 125 files, started 20:18:12, duration 51.67s.
- Fresh typecheck: exit 0.
- Fresh full lint: exit 0.
- Home HTTP200; fetched stylesheet HTTP200 contains the updated left-wing flex/16px rule. The CSS compiler reorders declarations; initial order-sensitive diagnostic returned false, then actual emitted rule inspection confirmed the update.
- Diff whitespace check: exit 0, existing LF/CRLF warnings only.
- No browser screenshot, actual box measurements, responsive interaction run, production build rerun, merge or deployment is claimed in this correction.

The requested visual acceptance gate remains OPEN. Do not equate unit/HTTP success with a visually verified fix.
