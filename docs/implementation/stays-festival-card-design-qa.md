# Festival card — 2026-12-05

## Implementation

Installed the approved illustrated variation `exec-6f4a39a5-90e9-45bf-bb99-ed469494ba56.png` as `public/images/stays/eli-festival-approved.webp` (2172 × 724, quality 94 WebP encoding only, no crop or artwork edits).

The card follows the offers card at `/fa/stays#stays-festival`. Actual HTML title «جشنوارهٔ اقامت» and subtitle «بهانه‌ای برای باهم ماندن» are centered within the right gold arch, clear of the turquoise ribbon. Typography uses restrained gold/cream to suit the illustrated poster. Mobile retains a readable two-line title. The link «کشف اقامتگاه‌ها» opens the existing catalog.

The visible status note states that no active festival has been published. No event date, discount, price or attendance claim was invented.

## Browser verification

- Official service on port 3000: desktop screenshot confirms the exact selected illustration and text within the arch.
- 390 × 844 mobile screenshot: title fits the arch, artwork keeps its full composition, action remains readable beneath the image.
- Clicking the card action reaches `#stays-catalog`.
- Temporary viewport override reset after verification.

## Code checks

- Existing discovery, directory and page tests: 9 passed across 3 files.
- Scoped whitespace check passed.
- TypeScript (`npx tsc --noEmit --incremental false`) passed.
