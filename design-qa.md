# Homepage hybrid design QA — 2026-10-17

Approved direction: option 1 header, editorial, store gateways and footer; option 2 hero and CTA placement. No product/architecture decisions changed.

## Reference and capture evidence

Source images: C:/Users/weedo/.codex/generated_images/01a0ebbf-0ba4-79f3-8d6d-40062dbbae43/exec-f44f3f49-8dd7-4b9e-aa5f-c0d2761f75aa.png (option 1) and exec-67450e73-873c-43d3-afd3-42c1e5b21459.png (option 2), both 1086 × 1448.

Evidence files are in ../../outputs relative to this repository:

- home-hybrid-reference-native.png: 1086 × 1456 assembled reference, not a production asset.
- home-hybrid-reference-2026-10-17.png: reference normalized to 1440 × 1931.
- home-build-before-qa-2026-10-17.jpg: initial browser render, 1440 × 2212.
- home-comparison-initial.png: initial side-by-side comparison, inspected.
- home-build-final-desktop-2026-10-17.jpg: final render 1440 × 2180.
- home-comparison-final.png: final side-by-side comparison 2888 × 2180, reference left / actual right, inspected together.
- home-build-final-mobile-2026-10-17.jpg: 390 × 3440, inspected.

Desktop CSS viewport 1440 × 1920; mobile CSS viewport 390 × 844. Screenshot output is 1 image pixel per CSS pixel. Overrides reset after responsive QA.

## Iteration and fidelity

Initial P2: hero heading/CTA and lower-section typography were too small. Removed unrequested hero eyebrow, enlarged heading and CTA, widened body layout and adjusted story/card typography. Recaptured and inspected the combined final board; issue resolved.

Typography: self-hosted Vazirmatn; strong white Persian hero headline, RTL copy and left-side CTA group match approved hierarchy. Layout: white header, image-right editorial pairs, three photographic store cards, cyan grouped footer. Colors: cyan primary, white hero lettering and yellow/cyan/pink store badges. Imagery: new concept photographs reproduce scene roles, not identical generated pixels. Copy: real published source content replaces fictional mockup headlines. Jeweli replaces the mockup's erroneous gallery store gateway. Fake social/terms links were not copied.

Mobile: stacked store cards and footer groups; no horizontal document overflow (390 = scrollWidth). Heading, CTAs and conceptual-image labels remain readable. Natural image cropping differs by viewport.

## Functional and technical evidence

- Chrome desktop discovery disclosure opens; Escape collapses and returns focus.
- Mobile menu and nested shops disclosure open. First Escape closes nested disclosure; second closes mobile menu and returns focus to its toggle.
- Real store destinations and shared utility URLs verified in rendered navigation and unit tests.
- Browser warning/error log returned an empty list in this checked tab.
- 265 unit tests / 74 files pass; TypeScript, ESLint and production build pass.

Limits: no end-to-end purchase, authentication, screen-reader certification or production deployment test in this change. Existing sample editorial content remains explicitly sample content. Generated images are illustrative, not evidence of actual destinations or saleable inventory. Independent storefront headers and footers are retained by the existing SiteFrame boundary.

Final result: passed
