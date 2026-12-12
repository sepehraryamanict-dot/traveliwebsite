# Approved gallery implementation — 2026-11-23

Implemented the owner-approved visual on /fa/gallery using the existing official port 3000 worktree. The old exhibition carousel is replaced by three editorial collection panels and the mirrored Eli dusk vignette. The gallery-only header uses dark Russian blue; shared global navigation and account/cart/language routes remain real.

The category strip supports RTL horizontal scrolling, keyboard focus and previous/next arrows. Its left search filters public titles/previews and preserves selected category/access. The white selected section uses the exact heading منتخب شما and compact landscape cards with dark caption gradients. The original authorized catalog and photo-offer links remain below it.

## Asset record
Built-in ImageGen was used, then Sharp converted/optimized assets to WebP. Files are stored under public/images/gallery/:
- eli-sunset-v1.webp: supplied photo 1670928652253.jpg; mirror the seated woman, hat, shadow and dusk scene leftward; remove bright solar focal point; soften into Russian navy. 1000×1250.
- caspian-forest-v1.webp: misty layered northern Iranian forest hills, natural greens, portrait editorial travel photography. 1000×1500.
- gulf-coast-v1.webp: turquoise Gulf bay, pale cliffs and small wooden boats, portrait editorial photography. 1000×1500.
- lut-desert-v1.webp: orange dune ridge, small traveler and footsteps, distant mountains. 1000×1500.
- selected-heritage-v1.webp: turquoise Persian mosque/courtyard, clean landscape photography. 1200×849.
- selected-wildlife-v1.webp: mountain ibex on rocky outcrop with snowy mountains. 1200×850.
- The existing public/images/home/editorial-lake.webp is reused.
All asset prompts exclude UI text, watermarks and baked caption shading. CSS owns the approved transparent caption gradients.

## Decisions
- Use the existing active worktree and approved database; no reset, provider change or publication.
- Preserve pre-existing homepage/fanclub changes.
- All-level discovery has no selected access pill; explicit filters alone control aria-current and filled state.
- Use the site's actual Vazirmatn font and real canonical taxonomy.
- Editorial selection links browse categories; only actual existing photo offers lead to purchase. No invented prices, counts or verified location claims.

See root design-qa.md for evidence, verification and the independent review fix.
