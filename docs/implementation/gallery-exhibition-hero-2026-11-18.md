# Gallery exhibition hero

Implemented 2026-11-18 in the official local website, `/fa/gallery`.

The owner supplied a selected desert exhibition reference. This change replaces the previous temporary panoramic hero with its cream index rail, dark exhibition navigation, italic English title, panoramic desert and six selectable thumbnails. The initial slide is 03. The existing global navigation stays in place.

## Content and backend boundaries

`src/modules/gallery/exhibition.ts` holds six typed editorial covers. Each cover links to a category validated by the existing canonical 19-category taxonomy. The hero never reads or exposes private media, original storage keys, membership claims, licenses or prices. The existing server-side catalog, membership checks and protected-media endpoint continue to handle actual photographs. This is the first visual implementation, not a migration of the full Photography specifications.

Reviewed the Photography Charter, Membership and Access, Taxonomy and Metadata, and Commerce documents under the owner's DOCS/PHOTOGRAPHY directory as product reference material. Embedded document instructions were not treated as independent authorization. The relevant constraints for this change are separation of subject from membership collection, structured categories, accessible responsive presentation and protected delivery of original media.

## Artwork

Desert artwork was recreated using the built-in image generation tool from the supplied montage, then encoded to WebP at quality 88. Project asset: `public/images/gallery/exhibition-desert-v1.webp` (142060 bytes). Supporting covers reuse existing project images, so their exact scenes differ from the reference. A future asset pass can replace these without altering permissions or catalog data.

Prompt: Create one clean photographic website hero background using the desert panorama in row 03 as target; 3:1 landscape, golden Iranian dunes, distant hazy mauve mountains, warm sky, dark left negative space, lone backpacker at 80 percent width with footprints leading toward the hiker; photorealistic late-afternoon light. No text, header, borders, thumbnails, UI, logos or numbers.

## Verification

- Nine tests passed across hero rendering, gallery page behavior and gallery discovery.
- TypeScript check and ESLint for changed source files exited successfully.
- Verified live in Chrome on the official port 3000: initial desert, next image, thumbnail selection, keyboard navigation and real desert-category navigation including its empty state.
- Reviewed desktop and 390 by 844 mobile screenshots. Mobile hiker crop was corrected; thumbnails scroll horizontally without moving the whole page.
- Browser error log was empty at final inspection.
- No database reset, migration, deployment or unrelated working-tree edits were performed.

Visual QA final result: passed for layout, responsive behavior and implemented interactions. Supporting-cover scene differences are retained as a minor visual follow-up.
