# Gallery gateway and full-width photographic heroes — v0.3.7

2026-10-17. Approved design: homepage equipment → souvenirs → gallery → Jeweli; full-width overlay heroes on all four landing pages.

Affected: homepage component/test; catalog and souvenir hero components/tests; gallery page plus new GalleryHero/test; storefront hero stylesheet; four new local WebP assets. No permission, membership, media-serving or checkout logic changed. Gallery locked/public visibility and license-offer links remain in the original server-rendered catalog.

Gallery homepage section uses shared Traveli white/cyan/pink palette, not an independent storefront theme. Gallery page now has hero actions to #gallery-catalog and /fa/plans. Store actions retain real catalog and guide anchors. Text/actions remain over photos on desktop and mobile, supported by a contrast overlay. Mobile crop adjusted leftward to retain the photographic subject.

## Asset provenance

Built-in image generation produced four 2172 × 724 (3:1) conceptual photos, preserved at C:/Users/weedo/.codex/generated_images/01a0ebbf-0ba4-79f3-8d6d-40062dbbae43:

- Equipment: exec-42aa28ee-1526-466b-85d8-d9e233fe2323.png — backpack/tent at mountain dawn, subject left, dark forest copy space right.
- Souvenirs: exec-9b424248-5101-45d9-ae1c-9d387374a070.png — ceramic bowl/woven basket in artisan workshop, terracotta copy space.
- Jeweli: exec-4f27bd59-6654-4c8a-8c07-ad0cc048b7ef.png — gold/turquoise pendant on matte navy fabric, dark copy space.
- Gallery: exec-17db4e36-4318-4e10-877e-da8a5dbfd2ec.png — alpine lake/mountains at sunset, traveler left.

All prompts specified panoramic photographic website hero, no text/logos, uncluttered right half for overlay copy and temporary concept rather than actual inventory. Final project assets: public/images/home/hero-{gear,souvenirs,jeweli,gallery}.webp, quality 86. Source files retained; visible captions identify temporary/conceptual imagery.

## Verification

Updated order/image regression checks observed failing before implementation; 273 tests pass after implementation. TypeScript, ESLint and production build pass. Chrome visually checked all four desktop heroes; measured Jeweli hero/image widths equal viewport content width (1353px). 390px mobile check found no horizontal overflow and photo remains full hero width. Adjusted object-position from 40% to 20% after mobile subject visibility review.

Gallery primary action reached #gallery-catalog. Homepage DOM order independently verified: equipment, souvenirs, gallery, Jeweli. Evidence: ../../outputs/gallery-panoramic-proof.jpg and ../../outputs/jeweli-panoramic-proof.jpg. No production deployment or full purchase-flow test claimed.
