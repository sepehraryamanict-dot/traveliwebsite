# Travel equipment day and night implementation

Approved visual: `exec-12d6ab1e-f910-4b0c-8f21-e853ba7f0fde.png` in the current conversation. User requested implementation in the existing page, with dark and day modes.

## Design
Technical olive backpack hero at left, Persian heading and actions at right, fine detail callouts, lime accents and category links. Dark canvas #111A20, raised surface #172229; day canvas #F3F6FA, white surfaces, dark ink. Keep existing logo, navigation, catalog queries, pagination, comparison, guide and published product data. Illustrative hero details are not product specifications.

## Implementation
- [x] Add responsive semantic hero with generated transparent artwork and real category links.
- [x] Share the existing home theme preference and add accessible equipment theme toggle.
- [x] Scope day/night tokens and styles to the travel storefront; preserve other storefronts.
- [x] Test theme controls and category navigation, run relevant unit tests, TypeScript and lint.
- [x] Inspect desktop/mobile in both themes on the official port 3000 and record visual QA.

Use existing checkout and official runtime. Preserve unrelated working changes. No deployment or database changes.
