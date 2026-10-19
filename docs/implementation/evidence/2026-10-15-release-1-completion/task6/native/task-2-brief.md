### Task 2: Durable photo publication aggregate and schema
Modify prisma/schema.prisma; add prisma/migrations/202610150002_photo_licenses/migration.sql. Create src/modules/gallery/photo-offers.ts and shared photo-locks.ts. Add PhotoOffer/PhotoOfferRevision,PhotoOrder/PhotoPaymentEvent,PhotoLicense,PhotoRefund schema with FKs, version/money/state checks, immutable financial/revision/provider evidence and partial ACTIVE-license uniqueness. Do not change old GalleryItem viewing behavior. Explicit Admin creation may create selected allowlisted original MediaAsset only.
- [ ] Real PostgreSQL RED for guarded create/workflow/CAS, draft/published snapshot separation, private-original validation, immutable revision/FK and fresh revoked Admin.
- [ ] Implement publication repository with user-before-offer locks and strict projections; GREEN.
- [ ] Update migration-count restore assertion12, add published photo revision/assets to cold fingerprints; run native publication,allunits,typecheck/lint,restore and commit.
Tests tests/integration/photo-offers.test.ts; tests/operations/restore.test.ts.

