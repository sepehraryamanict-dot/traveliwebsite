# Home merged header — v0.3.8

2026-10-18. User approved reference-inspired header/hero shape with existing home hero copy/actions retained in their current area. Reference: C:/Users/weedo/OneDrive/Pictures/Screenshots/Screenshot 2026-10-18 125821.png.

Affected: public-navigation.tsx, its route-isolation regression test and home.css. No imagery, links, copy, commerce or internal page headers changed.

Home-only class makes navigation transparent over the hero. Existing supplied transparent logo sits centrally in a white tapered crest; menu and utility groups occupy the sides. Hero has rounded outer corners and a narrow white page gutter. Hero height/top padding compensate for removing the former header flow height, preserving the desktop copy/action area. On mobile the centered crest stays above a utility row and a keyboard-operable menu, with hero copy below.

Regression test observed failing before implementation, then passes for home-only styling and standard gallery header. 274 unit tests pass, TypeScript and ESLint pass. Browser inspected desktop and 390px mobile, no horizontal overflow, shops dropdown/Escape and mobile toggle/Escape work. Logo center measured 187.5px on 375px content area (390px browser including scrollbar). Viewport restored after testing.

Evidence: ../../outputs/home-merged-header-2026-10-18.jpg and ../../outputs/home-merged-header-mobile-2026-10-18.jpg. Build result recorded after completion. Local preview only; no merge/push/deployment.

Production build completed successfully (exit 0).
