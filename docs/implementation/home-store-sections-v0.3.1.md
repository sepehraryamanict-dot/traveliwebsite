# Homepage store sections — v0.3.1 (2026-10-17)

Correction: the preceding conversation confirmed section ordering but did not implement it. This revision implements the approved design.

Affected files: TraveliHome component, home.css, homepage tests, this log. Original Source documents remain unchanged.

Replaced the three-card grid with three separate full-width, named sections in this exact order: travel equipment, souvenirs, Jeweli. Equipment uses forest green/orange, souvenirs earth/terracotta, Jeweli ivory/charcoal. Large conceptual images and alternating desktop image/copy layout retain real store links. Mobile stacks image then text. Hero, public header/footer and independent store pages are unchanged.

Regression test was observed failing before implementation because named sections were missing. After implementation: 266 tests pass, TypeScript and lint pass. Local preview was initially offline; restart uses a new disposable seeded test database and existing native PostgreSQL binaries, not production data. Browser verification recorded separately below.

Browser verification: Chrome rendered the three named sections in approved DOM and visual order. Desktop equipment image/right and copy/left verified; souvenirs reverses image placement. Mobile 390px viewport reports one grid column for all sections and no horizontal overflow. Actual viewport screenshot: ../../outputs/home-store-section-proof.jpg. Full-page capture did not reliably paint decoded images, so it is not used as visual completion evidence. Hero/header/footer were not modified. Preview is running on http://127.0.0.1:3000/fa.
