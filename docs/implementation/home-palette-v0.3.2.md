# Homepage palette correction — v0.3.2

2026-10-17. Explicit user correction supersedes v0.3.1 section colors: store-specific palettes belong inside store pages only.

Affected: home.css and homepage regression tests. Three full-width sections retain equipment → souvenirs → Jeweli order and alternating image placement. Home sections now share white / pale cyan surfaces, dark Traveli text, cyan actions and accessible dark-teal icons. Storefront CSS and pages, hero, header and footer are unchanged.

Added regression check for shared home palette and absence of section-specific accent overrides. Observed failing before CSS correction.

Verification: 267 unit tests pass; TypeScript and lint pass. Chrome computed styles confirm white/pale-cyan/white section backgrounds, shared #172b36 text and #5ee6ed buttons. Viewport screenshot inspected and saved at ../../outputs/home-traveli-palette-proof.jpg.
