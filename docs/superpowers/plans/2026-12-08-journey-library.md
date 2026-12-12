# Journey library implementation plan

> Execute inline with superpowers:executing-plans. User approved construction on 2026-12-08.

**Goal:** Build the Traveli Magazine journey library and matching open-notebook reader.
**Architecture:** Preserve published Narrative reads and visibility rules; add separate Journey presentation components. Experience/news pages keep their existing presentation. No database changes or invented published stories.
**Tech Stack:** Next.js Server Components, React, CSS Modules, native links and progressive CSS view transitions.
**Spec:** Approved conversation: realistic poetic library, Eli writing beside shelves, real story books, matching notebook reader.

## Constraints and review focus
- Official checkout and preview on port 3000; preserve unrelated uncommitted work.
- User supplies hero and narrative photography; gracefully render without missing-image requests.
- Empty library and service failure remain distinct; no fake author, destination, season, or chapter data.
- Direct detail entry and reduced motion work without animation support.
- Long Persian titles, mobile widths, missing covers, and published-only related links remain readable.

## Tasks
- [ ] Add tests for empty library, real book links, experience filtering and matching reader identity.
- [ ] Build shelves (latest / previous notebooks), accessible all-story index, image slot with graceful fallback and magazine navigation.
- [ ] Build notebook reader with real paragraphs, linked experiences, published related links, close-to-shelf navigation and reduced-motion animation.
- [ ] Rename navigation feature to مجله تراولی; preserve other nav changes.
- [ ] Write asset scenarios, run focused tests / typecheck / lint, inspect official browser at desktop and mobile.

The current data has no curated collections, chapter headings, authors or image sequence. Do not fabricate them. Use chronological shelves, body paragraphs and existing published covers. Rich chapters and multiple inline photos need a later CMS extension.
