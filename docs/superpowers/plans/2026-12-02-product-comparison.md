# Equipment product and comparison design implementation

Approved visual references: product `exec-996d2837-8d79-4c45-91c5-12355c100eb9.png`, comparison `exec-83b07b70-b0bc-44af-b2bc-684b42f43805.png` in conversation. User approved implementation, with larger spaced main navigation and approved website controls on both pages.

## Scope
- Product detail: reusable technical product visual with real catalog image/specifications, four illustrated detail views only where supplied, thumbnail navigation, existing purchase/review/editorial/related slots, specification/description/reviews tabs.
- Comparison: same charcoal/turquoise/lime identity, aligned product columns and data rows, real candidates, remove/replace, clear, differences filter. Keep all existing validation, ratings, editorial and commerce behavior.
- Header and controls: readable 15–16px links and explicit gaps, theme/language/account/search/cart/menu available. Use the existing primary button and rounded outlined controls, turquoise information accents, lime primary action only.
- Existing official runtime port 3000. No database writes, synthetic products, or changed product claims. Illustrations remain visibly identified for seed data. Other storefront product views stay unchanged.

## Tasks
- [x] Reusable data-driven product visual and tests.
- [x] Travel product detail integration and accessible tabs.
- [x] Comparison design and difference filtering with tests.
- [x] Travel comparison frame, header spacing, day/night and mobile styling.
- [x] Unit, lint, TypeScript and browser checks; matched visual QA and code review.
