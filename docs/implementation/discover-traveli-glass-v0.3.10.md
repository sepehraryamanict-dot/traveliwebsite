# Discover Traveli and glass navigation — v0.3.10

2026-10-18. User approved new disclosure with About Traveli (/fa/about), About Eli (/fa/about-eli) and Contact (/fa/contact).

Affected: public-navigation.tsx, public-navigation.test.ts and home.css. Added third disclosure using existing state, outside dismissal, route handling and Escape/focus behavior. Three disclosure buttons/panels use translucent fills, light borders, soft shadows and backdrop-filter declarations, with readable solid/translucent fallback and reduced-transparency surface handling. No routes or external services created.

Home menu collapses at 1100px to avoid tablet logo displacement. Standard non-home header wraps into two rows at tablet sizes. Mobile expanded menu scrolls within available viewport height. Main hero/copy/actions unchanged.

Regression observed failing before implementation; 275 full-suite tests, TypeScript and lint pass. Desktop new menu opens, Escape closes; mobile nested Escape returns focus then closes outer menu; no horizontal overflow at 390px. Panel visible text and real destinations verified. Browser computed backdropFilter returned none in checked environment, so actual blur support is not asserted; translucent fallback was visually inspected. Evidence ../../outputs/home-glass-navigation-2026-10-18.jpg. No production deployment/merge.
