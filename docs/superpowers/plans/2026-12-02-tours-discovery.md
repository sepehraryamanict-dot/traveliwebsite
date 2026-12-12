# Tours discovery implementation plan

Goal: place the frozen previous hero (exec-45cf8bc4) without image edits and implement the owner-approved section order with six image-free linked campaign banners.

Approved spec: this chat's section proposal and owner amendments, including no banner images until individual design approval. Preserve existing published-content boundaries and no booking/payment functionality.

Architecture: reuse published tours and directory; add a discovery composition and six collection routes. White, soft turquoise and pastel pink, existing Vazirmatn headings. Use the frozen raster intact with an accessible live link to the directory. No database changes, invented inventory or media generation.

- [x] Add conservative collection matching and tests (explicit last-minute labels only; cancelled/expired schedules excluded from discovery).
- [x] Copy frozen image unchanged; create hero, search, featured, upcoming, travel styles, destinations, festivals, full directory and FAQ; distribute six image-free banners between them.
- [x] Add collection route with actual filtered published records and existing pagination; unknown collections return 404.
- [x] Verify focused tests, typecheck/lint, live route, desktop/mobile rendering and links on official port 3000.

Execution: inline in the existing owner-approved linked worktree; preserve unrelated edits. No commit/push/deployment requested. The previous image means the image immediately before the rejected final edit: exec-45cf8bc4-7aee-431e-a419-7607fc9d0007.png. No modifications to its pixels.
