-- REVIEW ONLY. NOT APPLIED. Do not place in prisma/migrations before owner approval.
-- Assumes PostgreSQL and current quoted Prisma table names. No legacy data is published automatically.
BEGIN;
CREATE TABLE "PhotoCategory" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "slug" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "translations" JSONB NOT NULL DEFAULT '{}',
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PhotoCategory_status_check" CHECK ("status" IN ('ACTIVE', 'INACTIVE', 'ARCHIVED'))
);
ALTER TABLE "GalleryItem"
  ADD COLUMN "categoryId" TEXT,
  ADD COLUMN "publicationStatus" TEXT NOT NULL DEFAULT 'Draft',
  ADD COLUMN "publishedAt" TIMESTAMP(3),
  ADD COLUMN "featuredOrder" INTEGER;
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "PhotoCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "GalleryItem_categoryId_idx" ON "GalleryItem"("categoryId");
CREATE INDEX "GalleryItem_publicationStatus_publishedAt_id_idx" ON "GalleryItem"("publicationStatus", "publishedAt", "id");
CREATE TABLE "PhotoDestination" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "galleryItemId" TEXT NOT NULL,
  "destinationId" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PhotoDestination_role_check" CHECK ("role" IN ('PRIMARY','RELATED')),
  CONSTRAINT "PhotoDestination_item_fkey" FOREIGN KEY ("galleryItemId") REFERENCES "GalleryItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PhotoDestination_destination_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PhotoDestination_item_destination_key" UNIQUE ("galleryItemId", "destinationId")
);
CREATE UNIQUE INDEX "PhotoDestination_one_primary_idx" ON "PhotoDestination"("galleryItemId") WHERE "role" = 'PRIMARY';
CREATE INDEX "PhotoDestination_destinationId_role_idx" ON "PhotoDestination"("destinationId", "role");
COMMIT;
