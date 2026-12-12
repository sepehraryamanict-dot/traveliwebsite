# Experience pages implementation plan

> Execute inline using superpowers:executing-plans. User explicitly requested execution of previously approved design and photo frames.

**Goal:** Audit journey page, improve its shelf materials, then build all approved experience list sections and a matching experience reader.
**Architecture:** Keep published Narrative visibility, server-owned media paths, parent dependency, related-link hydration and reviews unchanged. Server presentation plus a small client explorer filters real public entries by query and published parent. Static editorial frames illustrate interests; never fabricate category membership or travel facts.
**Tech Stack:** Next.js Server Components, React, TypeScript, CSS Modules, existing PostgreSQL reader; no dependencies or database migrations.
**Spec:** Approved conversation: photo-led experiences, featured experience, interests, visual list, close-up photo series, practical preparation, linked journey and closing/shared footer.

## Constraints and review focus
- Official checkout and port 3000. Preserve approved journey images and unrelated dirty files.
- Only published data, no fake duration/cost/season/author or category assignments.
- Empty/unavailable/404 states remain distinct. Visible experience still requires live parent.
- Missing photos render labelled frames with stable aspect ratio; no broken URL requests.
- Long Persian titles, keyboard controls, no-result filters, mobile overflow, coverless details and escaped prose must work.

## Tasks
- [x] Audit journey sections, six assets, live links; record CMS/content gaps.
- [x] Add shelf depth/wood grain/joinery/page edges through CSS; verify mobile.
- [x] Write failing tests for photo slots, published-only featured links, parent filtering, Persian query and detail prose/reviews.
- [x] Build experience assets/frames and page sections, client explorer, detail layout; connect public.tsx while preserving publication guards.
- [x] Prepare named photo scenarios and exact dimensions/slot locations.
- [x] Run relevant tests, typecheck, lint and whole suite with bounded workers; browser desktop/mobile; final independent review.

## Files
experience-assets.ts (server allowlist reader), experience-photos.tsx (slots and stable frames), experience-pages.tsx/css (server list/detail presentation), experience-explorer.tsx/css (query and parent filtering); tests adjacent. Integrate in narrative/public.tsx. Shelf refinements in journey-library.module.css and library-editorial.module.css.

Rich inline media, factual activity metadata and curated categories need an explicit CMS model extension; do not simulate them with static facts. All planned visual sections ship now with honest placeholders, while article content remains actual published paragraphs and covers.


## Verification and limitations

TypeScript and ESLint passed. Final narrative UI/domain checks: 37 tests passed across 12 files. Full suite before final search normalization regression: 662 total, 658 passed, 4 unrelated failures in catalog-hero.test.ts, four-pages.test.tsx (2), site-frame.test.ts. No production build executed. Browser verified both pages at 1440,390,320 pixels, HTTP200, one h1, no overflow/broken images/page errors, filter reset passed. New ten photo frames are present. Independent reviewer found Persian whitespace mismatch; a failing regression was added and normalization corrected, followed by green related checks.

No published narrative data exists in current environment, so real detail navigation/reviews cannot be browser-verified against a published entry yet. Details use tested snapshot fixtures. Interest cards are editorial themes, not fabricated taxonomy filters. Multi-image story bodies, factual duration/season/cost, author fields and managed curated collection membership remain future CMS/data work.

