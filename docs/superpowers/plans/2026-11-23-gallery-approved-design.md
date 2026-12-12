# Gallery approved design implementation plan

**Goal:** Implement the owner-approved gallery mockup from this chat on the official /fa/gallery preview.
**Architecture:** Reuse existing shared navigation, gallery authorization service and photo-offer reader. Replace only the exhibition UI; add a scoped CSS module, accessible discovery toolbar, and compact editorial selection. Search operates only on already-authorized public metadata. Existing protected media and purchase routes remain the source of access decisions.
**Tech Stack:** Next.js App Router, React, CSS Modules, Phosphor, Vitest, Playwright.
**Spec:** Approved mockup exec-55e197fa-b2eb-4a30-a5e4-f35d4b241fb4.png and the explicit owner instructions in this chat.

## Constraints
- Official instance at port 3000; active junction is code-worktrees/traveli website.
- Dark Russian blue header and hero; coast/desert/Caspian columns; mirrored, blurred Eli dusk image with subdued sunlight.
- Public/Exclusive/VIP controls above large Eli image. Search at left of navy category strip; RTL horizontal categories.
- White selected section headed منتخب شما with landscape cards (half previous portrait height).
- Strong black transparent caption gradient on every photo card.
- Preserve existing dirty homepage edits. No seed/reset, provider changes, or publishing.
- Use current canonical categories, authorization and real offer links. Editorial covers never represent protected media.

## Review focus
Search must preserve category/access and never search protected bodies; invalid repeated filters fail closed; locked content has no protected image URL; narrow widths contain navigation without page overflow; long category names remain scrollable and keyboard accessible.

## Tasks
1. [x] Add regression coverage for combined search filters, invalid repeated search, approved hero labels/access URLs and locked gallery behavior. Run targeted Vitest and observe failures.
2. [x] Replace GalleryHero; add GalleryToolbar and GallerySelections with module styles; integrate existing catalog and safe public-metadata search; scope navy header CSS to gallery. Reuse existing coast/desert/editorial images and create supplied-photo Eli asset plus Caspian forest asset.
3. [x] Run targeted tests, typecheck and scoped lint. Capture desktop/mobile on official instance, exercise search/categories/access/menu/empty state, inspect console and compare against approved mockup. Save design-qa.md and evidence; fix material issues.

Implementation method: native in this existing active worktree, as authorized by owner. Asset work may be delegated as directed by image-to-code skill. Do not commit unrelated work.

