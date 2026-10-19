# Home hero mirror / RTL and plain triggers — v0.3.11

2026-10-18. User clarified rotation means horizontal mirroring (not carousel/angled rotation).

Affected: home.css, public-navigation.tsx, home and navigation regression tests. Home photo alone uses scaleX(-1); logo, text and other images are not mirrored. Hero content and action group now right aligned, primary action on the right. Discovery/shops triggers have transparent backgrounds, no borders/shadows/blur; home text remains white, internal light headers inherit dark readable text. Only disclosure panels retain glass styling. Shops and Gallery positions exchanged.

Two regression assertions observed failing before implementation. Chrome desktop visually verified mirrored traveler at left, copy/actions at right, new nav order; mobile 390px reports scrollWidth 375px, computed alignment right and photo transform matrix(-1,0,0,1,0,0). Trigger background transparent/border 0px while panel background remains translucent navy. New discovery panel opens and Escape closes. Evidence ../../outputs/home-rtl-mirrored-2026-10-18.jpg.
