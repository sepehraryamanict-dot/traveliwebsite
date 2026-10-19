# Transparent supplied logo — v0.3.6

2026-10-17. User explicitly authorized local image processing after built-in editing failed.

Source JPG retained unchanged. scripts/extract-logo.mjs removes near-white/cream background, derives soft alpha edges and trims excess margin without redrawing lettering, diamonds or tagline. New asset public/images/traveli-logo-transparent.png: 2089 × 627, RGBA. 3,922,899 source pixels removed; output has genuine alpha.

Shared BrandLogo now consumes transparent PNG at all existing locations. CSS uses contain rather than crop and retains a transparent wrapper. Store bridge uses its own light/turquoise panel color rather than a white logo rectangle so the original dark logo remains readable; focus outline adjusted accordingly. Store-specific wordmarks unchanged.

Regression check observed failing against old JPG reference before switch. Original assets are not deleted. Image generation was not used for this final artifact; deterministic local Sharp processing was explicitly approved by the user.

Verification: output channels=4, 1,005,630 fully transparent output pixels and corner alpha=0; source-preserving extraction visually inspected. 272 unit tests pass; TypeScript passes. ESLint command was still running at this checkpoint, so no final lint result is asserted. Chrome home visibly renders the transparent asset; screenshot ../../outputs/transparent-logo-home-proof.jpg.
