# Photography gallery implementation plan

Goal: complete reversible gallery behavior while preserving the owner-approved visual layout and existing domain authorities.
Architecture: server-rendered gallery using GalleryItem, central entitlements and the existing protected media endpoint. Client components are limited to image failure handling, lightbox and existing toolbar. No provider, payment, ownership or access-policy change.
Spec: Photography documents 001–009 in the owner-supplied PHOTOGRAPHY directory; user instruction on 2026-12-01 reserves visual design and requires approval for consequential changes.

## Constraints
- Preserve all existing uncommitted changes; no commit, push, migrations, seed or database mutation.
- Use the official worktree and existing preview on port 3000.
- Do not manufacture publication dates, destinations, metadata, featured flags, prices or original-media links.
- Keep locked cards free of media URLs. Use protected previews only.
- Prepare the schema proposal as review files only. Owner approved preparation, not execution.

## Tasks
- [x] Add tests for independent filter removal, readable result counts, and public-only search normalization.
- [x] Extract public-text search into the gallery domain and add active filter links preserving the remaining query.
- [x] Extract a shared smart photo card; provide authorized preview lightbox with Escape, focus containment/restoration, image failure and detail navigation.
- [x] Reuse the existing gallery renderer for dedicated public/vip/exclusive routes, preserve query routing for current design links.
- [x] Add route loading/error/not-found states and gallery SEO description/Open Graph without protected media.
- [x] Add a valid standalone Atlas entry state linking to central Destination discovery; do not pretend photo/destination relationships exist.
- [x] Make existing photo detail route work for gallery entries without offers, preserving the existing purchase workflow.
- [x] Prepare additive schema/migration proposal and data/backfill review. Do not modify schema.prisma or generate/apply migrations.
- [x] Run gallery tests, full suite, lint, typecheck, build, safe integration tests and browser checks on official preview. Capture desktop and mobile evidence.

## Blocked product sections
Latest/featured published photography, real destination-linked photos and stories require catalog publication/relationship fields and real content. Dynamic taxonomy requires a reviewed schema change. Real blurred/watermarked derivatives require the approved media pipeline. Keep these explicitly incomplete; do not replace them with fixtures.

## Review focus
Malformed/repeated query params; public search never reads protected body; removing one filter preserves others; locked card includes no URL; no-offer detail remains navigable; lightbox cannot request an original; invalid collection routes cannot choose arbitrary entitlements; database errors remain sanitized.

