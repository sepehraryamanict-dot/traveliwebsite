# Journey content completion implementation plan

> Execute inline with superpowers:executing-plans. Owner explicitly requests implementation of the previously recorded remaining journey features.

**Goal:** Deliver real managed collection membership, chapter/photo editing, author/travel fields and local reading resume for existing Journey publication workflow.
**Architecture:** Add optional validated editorial JSON to existing Narrative definitions; legacy snapshots remain valid. Keep immutable publication pointers and staged review. Upload public-eligible media into private local storage, serve only media referenced by visible approved snapshots. No schema migration and no fabricated content.
**Tech Stack:** Next.js Server Actions, React, Zod, Prisma, existing Sharp runtime promoted to explicit dependency if needed, CSS Modules, localStorage progressive enhancement.
**Spec:** Owner-approved journey library design and remaining-items audit in docs/implementation/journey-page-audit-2026-12-09.fa.md.

## Constraints
- Official checkout and port3000; preserve unrelated work and approved images.
- No DB reset, reseeding, migration, invented author/travel data or automatic publication.
- Collections limited to approved places/slow/nature; chapter ids stable, unique and safe; plain text escaped.
- Photo selection limited to registered public supported media; serving rechecks visible snapshot membership and media visibility.
- Legacy body remains introduction/full text; optional ordered chapters follow it. Index/search includes chapter text.
- Resume stores only narrative id, publication version and reading position locally, no server telemetry. Storage failure harmless; no automatic scroll.

## Files and tasks
- [ ] Domain: types/editorial schema/search text; tests old snapshots, invalid/duplicate ids, ordered content and date validation.
- [ ] Admin: structured field editor for collections/author/travel/chapters/photos; form-state round-trip and error retention. Validate all selected media in transactions.
- [ ] Media: authenticated upload action, bounded raster decoding, private directory, supported registry, approved photo route; tests unpublished/private/unreferenced fail closed.
- [ ] Public: real collection links/filter/query metadata, book author/travel metadata, reader chapter index/body/figures, author and travel details; tests escaped content and collection counts.
- [ ] Resume: local storage parser, progress widget and continue/clear controls, version-aware, reduced-motion scrolling; tests malformed/private storage fallback and browser behavior.
- [ ] Verify: relevant tests, typecheck/lint, whole suite, official UI unauth guards and responsive cases. Isolated fixtures for populated browser preview only; never mutate official database for test content. Independent final review.

## Review focus
Editing publication retains original approved body and media; archive revokes delivery. Other narrative's media cannot be served via guessed ids. Multiple photos of same media permissible but chapter ids never duplicate. Experience records must preserve optional metadata when edited. Empty collections remain honest and back links work. Resume must survive route revisits but not resume the wrong publication.
