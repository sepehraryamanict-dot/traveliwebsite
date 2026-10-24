# Home tour banner and gallery navigation — v0.1.0

Date: 2026-10-19. Owner approved bounded in-chat design: taller **home** tour/event photo with four category journeys inside it; pill-shaped liquid-glass controls; gallery dropdown for all/public/VIP/exclusive; swap Contact and Membership. No tour-directory hero redesign was approved by this change.

## Implementation

- `HomeTours` category navigation now sits inside the image overlay before its concept-image caption. All four links retain real tour filters and target `#tour-programs`; festival label reads «فستیوال و رویدادها».
- Home banner minimum height 440px desktop / 480px small mobile, with content-driven growth; four pills wrap, using a two-column mobile grid. Frosted gradient, highlights and border use the existing Traveli palette, with focus outline, reduced-motion/reduced-transparency handling and an opaque blur-unsupported fallback. Current temporary desert image is retained and cropped with object-fit, not stretched.
- Home left order is Gallery → Contact → Membership (also mobile). Gallery uses distinct desktop/mobile/internal disclosure IDs and existing Escape/outside/blur dismissal. Left/right shared control sizing remains. Independent storefront headers remain unchanged.
- Gallery destinations: `/fa/gallery` and `?access=public|vip|exclusive#gallery-catalog`. Filters query the existing gallery entitlement code, not membership privilege changes. Guests can still see public previews of locked items, never their protected bodies/media. Protected media authorization remains unchanged.
- Missing access parameter means all; unknown, empty or repeated values display a controlled error and never silently fetch all galleries. Empty valid categories have recovery navigation. Filtered pages are noindex with base Gallery canonical. Gallery also exposes category navigation for switching/clearing filters.
- No migration, new package, privilege grant, production data edit, merge or deployment.

## Verification evidence

- TDD observed failures for old header order, absent gallery disclosures/links, category controls outside the photo, missing query parser, ignored page filter and real database tier filtering. Focused unit checks then passed.
- Disposable PostgreSQL test proves tier filtering selects the matching fixture only and guest VIP/exclusive results contain no protected body or mediaUrl; direct protected-media resolution is denied.
- Authored browser tests cover photo/control bounds at 390/1440px and update header gallery button/Escape expectations. These were **not executed** because prior browser-access policy remains in force. HTTP/static checks are not visual proof of clipping, blur appearance, contrast or actual keyboard interaction.
- Final unit suite: 113 files / 406 tests passed, exit 0. Full disposable-DB suite: 28 files / 109 tests passed, exit 0. Separate Typecheck passed; final Build/Lint completion is recorded below.
- HTTP `/fa`, `/fa/gallery?access=public`, `vip`, `exclusive`, and invalid `bad` all returned 200; invalid query rendered its recovery alert. Home response confirms all four category links inside the banner markup and Contact before Membership in the left group. HTTP/static evidence is not visual acceptance.
- Independent read-only review found two minor issues and both were corrected/rechecked: opaque fallback now remains opaque on hover; Gallery dropdown avoids guessing the active query from pathname (correct current-filter announcements remain in the Gallery page itself). No outstanding Critical/Important/Minor finding in that review.
- Unverified visual limit: internal main-header fit at 1101–1320px, including added Gallery caret/padding. Static review does not prove overflow or prove adequate fit; no speculative layout change made. Broader image readability, contrast and keyboard interaction remain unverified by a browser.

## Change log

Final Build and Lint: both exited 0 after the review fixes. Production build used only synthetic build-check settings following `verify-clean.mjs`, with no real credentials persisted. Compilation, TypeScript and page generation passed. `git diff --check` passed with existing CRLF notices only. Local preview remains the linked source worktree; nothing was merged into the original checkout or pushed.

- 2026-10-19 / v0.1.0: approved home banner, gallery access discovery and reordered header implemented. Prior Contact configuration, unfinished retail work and unrelated report edits preserved. No Frozen/production-readiness claim.
