# Photography catalog schema review

Status: PROPOSED — NOT APPLIED. Owner authorized preparation only on 2026-12-01. No changes to prisma/schema.prisma, no generated client, no database migration, no backfill.

## Scope and reason
GalleryItem currently has no publication status/date or Destination relationship; its categorySlug is a nullable scalar validated against a static record. This prevents truthful latest-published ordering, dynamic taxonomy and destination-linked photo discovery. Extend GalleryItem instead of introducing a parallel Photo table. Keep MediaAsset, Gallery/Entitlement, Destination, User and all commerce models intact.

## Proposed additions
- PhotoCategory: stable id/code/slug, editable name/description/translations, active/archive status, sort order. No permanent category enum. The 19 working categories become reviewed seed data after approval.
- GalleryItem: nullable categoryId, publicationStatus default Draft, publishedAt and featuredOrder. Keep categorySlug during the staged transition.
- PhotoDestination: reference existing GalleryItem and central Destination; PRIMARY/RELATED role, unique photo/destination relation, at most one primary. Destination owns geography; store no coordinates or duplicate country/province/city here.

## Safety and backfill
1. Review counts and existing gallery ids/category slugs/offer publication state with a read-only report. Do not export private bodies or storage keys.
2. Approve mapping of existing 19 slugs to PhotoCategory records. Unknown values must remain unresolved, not silently reassigned.
3. Approve publication for each existing entry. Do NOT infer Published from visibility or membership. Draft defaults are intentionally conservative.
4. Assign a real primary Destination only from verified editorial records. No fabricated location or automatic assignment from category/hero artwork.
5. Apply the reviewed additive DDL in an isolated migration test environment only after approval; generate Prisma client; run data integrity/access/regression tests.
6. Backfill explicitly approved records in a separate transaction. Do not deploy a reader that requires published/category/destination fields until the backfill is reviewed.
7. Dual-read legacy categorySlug during transition, then switch to categoryId once all mappings are verified. Do not drop legacy fields in this migration.
8. Enforce exactly one PRIMARY for a published photo in the publication transaction; the partial unique index enforces at most one. FK/checks alone cannot enforce at least one related row. This is an explicit follow-up acceptance test.

## Decisions still required before execution
- Approval of actual publication workflow mapping (existing content uses Draft/Internal Review/Approved/Published/Archived; photo offers use Draft/Review/Published/Unpublished/Archived). This draft stores strings without inventing a state machine.
- Whether a published legacy photo without verified primary Destination may remain published during migration; documents 003/005 differ between exactly one and at most one, and document 003 also lists mandatory location for unknown cases as open.
- Taxonomy translations should follow the existing locale architecture; the suggested JSON translation field needs review before schema activation.
- Exact publication/access/derivative readiness gate: no draft, failed asset or unauthorized variant may be exposed. Preview policy change is outside this DDL.

## Validation required
- Existing row counts/ids/relations survive; no Order/Payment/Ledger/MediaAsset/Destination duplication.
- Duplicate primary assignment fails; duplicate photo/destination fails; invalid role fails; orphan references fail.
- No published photo without the required real category/primary Destination after approved cutover.
- Draft/archived photos absent from list, detail, media and SEO; legacy filters remain compatible through dual-read.
- New admin category appears without code/schema modification; inactive category cannot be assigned to new content.

## Recovery
The proposed DDL is additive. First recovery is application rollback with new fields retained. Do not drop category/destination tables after use or erase references. Take and validate an authorized backup before actual migration. SQL is intentionally outside prisma/migrations to prevent accidental migrate deploy execution.
