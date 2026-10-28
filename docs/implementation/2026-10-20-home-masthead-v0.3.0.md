# Home masthead correction v0.3.0

Date: 2026-10-20. Status: implemented locally; visual acceptance pending.

## Evidence and changes

Owner screenshot `Screenshot 2026-10-20 180218.png` shows Destinations present and the logo centered, but both desktop navigation groups below the logo with utility controls above them. Navigation was moved to grid row 1 beside the logo; utilities now occupy an independent row 2. The hero text, buttons and their placement were preserved.

Home-specific geometry is consolidated in `src/app/navigation-layout.css`, removing competing home overrides in `home.css` and `tours.css`. The centered white logo crest uses a proportional 280×76 SVG with curved edges. Mobile columns remain symmetric with a clamped logo width. Internal-page geometry is retained separately.

## Verification

- Targeted header tests: 14/14 passed.
- Full unit suite: 431/431 passed, 125 files; run at 18:07:14, duration 38.94s.
- Production build, lint and diff whitespace checks passed.
- Responsive E2E assertions were authored but not executed. No browser/pixel verification is claimed; screenshot confirmation remains required.
- No backend change, production migration, merge, deployment or Frozen designation is included.

Preview-process availability must be checked independently from build success; the server was unavailable when this follow-up resumed and its existing local disposable-preview launcher was invoked again.
