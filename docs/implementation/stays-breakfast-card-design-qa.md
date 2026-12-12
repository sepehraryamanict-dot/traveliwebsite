# Breakfast card — 2026-12-05

## Implementation

- Added the approved breakfast artwork after the pool card on `/fa/stays`.
- Source: `exec-edffbbd3-a689-49eb-8b62-fb79263e843d.png`; WebP encoding only, 2172 × 724, no crop or artwork edits.
- Approved headline: «صبح را آهسته شروع کن».
- Approved subtitle: «صبحانه‌های محلی، در حیاط‌هایی برای ماندن».
- Approved action: «کشف اقامت‌های خوش‌طعم», linked to the existing BREAKFAST amenity filter.
- Gold raised lettering sits on the right wall below the hanging planter. Mobile keeps the headline and external action readable while hiding secondary overlay copy, consistent with the other panoramic cards.

## Browser verification

- Official instance: `http://127.0.0.1:3000/fa/stays`.
- Default desktop and 390 × 844 mobile viewport: artwork loads, headline stays within the wall, no collision with the planter or breakfast table.
- Breakfast guide expands with service information.
- Clicking the action reaches `?amenity=BREAKFAST#stays-catalog` and displays the filtered empty state, reflecting the absence of published matching accommodations.
- Temporary viewport override reset after verification.

## Code checks

- Accommodation discovery, directory and stays page tests: 9 passed across 3 files.
- `npx tsc --noEmit --incremental false`: passed.
- Existing unrelated whitespace warning in `src/modules/commerce/application/photo-pages.test.ts` left untouched.

## Next card preview

«یک شب در دل قصه»: generated preview `exec-5cfb0e17-dfc0-4e14-bc7c-b2cdb1c9a420.png`, showing Eli beside an open orsi doorway in an Iranian boutique-hotel guest room. Preview only; awaiting the owner's approval before installation.
