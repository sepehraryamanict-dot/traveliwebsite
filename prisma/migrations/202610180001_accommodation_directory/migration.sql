CREATE TABLE "Accommodation" (
  "id" TEXT NOT NULL, "slug" TEXT NOT NULL, "definition" JSONB NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'Draft', "version" INTEGER NOT NULL DEFAULT 1,
  "createdById" TEXT NOT NULL, "publishedRevisionId" TEXT, "publishedSlug" TEXT,
  "publishedAt" TIMESTAMP(3), "publishedTitle" TEXT, "publishedIntroduction" TEXT,
  "publishedType" TEXT, "publishedDestinationSlug" TEXT, "publishedDestinationName" TEXT,
  "publishedCapacity" INTEGER, "publishedAmenities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Accommodation_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AccommodationRevision" (
  "id" TEXT NOT NULL, "accommodationId" TEXT NOT NULL, "version" INTEGER NOT NULL,
  "state" TEXT NOT NULL, "definition" JSONB NOT NULL, "authorId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccommodationRevision_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Accommodation_slug_key" ON "Accommodation"("slug");
CREATE UNIQUE INDEX "Accommodation_publishedSlug_key" ON "Accommodation"("publishedSlug");
CREATE INDEX "Accommodation_publishedAt_id_idx" ON "Accommodation"("publishedAt", "id");
CREATE INDEX "Accommodation_publishedType_publishedDestinationSlug_idx" ON "Accommodation"("publishedType", "publishedDestinationSlug");
CREATE UNIQUE INDEX "AccommodationRevision_accommodationId_version_key" ON "AccommodationRevision"("accommodationId", "version");
CREATE UNIQUE INDEX "AccommodationRevision_accommodationId_id_key" ON "AccommodationRevision"("accommodationId", "id");
ALTER TABLE "Accommodation" ADD CONSTRAINT "Accommodation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AccommodationRevision" ADD CONSTRAINT "AccommodationRevision_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AccommodationRevision" ADD CONSTRAINT "AccommodationRevision_accommodationId_fkey" FOREIGN KEY ("accommodationId") REFERENCES "Accommodation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Accommodation" ADD CONSTRAINT "Accommodation_id_publishedRevisionId_fkey" FOREIGN KEY ("id", "publishedRevisionId") REFERENCES "AccommodationRevision"("accommodationId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;
