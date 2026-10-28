-- Additive: no legacy identity, snapshot or publication is rewritten.
CREATE TABLE "TravelPlace" (
 "id" TEXT PRIMARY KEY, "slug" TEXT NOT NULL UNIQUE, "kind" TEXT NOT NULL CHECK ("kind" IN ('COUNTRY','REGION','CITY')),
 "parentId" TEXT, "countryId" TEXT NOT NULL, "name" TEXT NOT NULL, "aliases" TEXT[] NOT NULL DEFAULT '{}',
 "sourceReference" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE','RETIRED')),
 "version" INTEGER NOT NULL DEFAULT 1, "updatedAt" TIMESTAMP(3) NOT NULL,
 FOREIGN KEY ("parentId") REFERENCES "TravelPlace"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
 FOREIGN KEY ("countryId") REFERENCES "TravelPlace"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
 CHECK (("kind"='COUNTRY' AND "parentId" IS NULL AND "countryId"="id") OR ("kind"<>'COUNTRY' AND "parentId" IS NOT NULL AND "parentId"<>"id" AND "countryId"<>"id"))
);
CREATE INDEX "TravelPlace_kind_countryId_status_idx" ON "TravelPlace"("kind","countryId","status");
CREATE INDEX "TravelPlace_parentId_idx" ON "TravelPlace"("parentId");
CREATE TABLE "OriginPlaceBinding" (
 "id" TEXT PRIMARY KEY, "originProvinceId" TEXT UNIQUE REFERENCES "OriginProvince"("id") ON DELETE RESTRICT,
 "originCityId" TEXT UNIQUE REFERENCES "OriginCity"("id") ON DELETE RESTRICT,
 "placeId" TEXT NOT NULL UNIQUE REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 "version" INTEGER NOT NULL DEFAULT 1, "updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK (("originProvinceId" IS NOT NULL)::int + ("originCityId" IS NOT NULL)::int = 1)
);
CREATE TABLE "Destination" (
 "id" TEXT PRIMARY KEY, "slug" TEXT NOT NULL UNIQUE, "kind" TEXT NOT NULL CHECK ("kind" IN ('CITY','ATTRACTION')),
 "definition" JSONB NOT NULL, "state" TEXT NOT NULL DEFAULT 'Draft', "version" INTEGER NOT NULL DEFAULT 1,
 "createdById" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
 "publishedRevisionId" TEXT, "publishedSlug" TEXT UNIQUE, "publishedCityId" TEXT REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 "publishedAt" TIMESTAMP(3), "publishedSearchText" TEXT, "publishedFeaturedOrder" INTEGER, "seedOnly" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK ("publishedCityId" IS NULL OR ("kind"='CITY' AND "publishedRevisionId" IS NOT NULL))
);
CREATE UNIQUE INDEX "Destination_live_city_unique" ON "Destination"("publishedCityId") WHERE "publishedCityId" IS NOT NULL;
CREATE INDEX "Destination_publishedAt_id_idx" ON "Destination"("publishedAt","id");
CREATE TABLE "DestinationRevision" (
 "id" TEXT PRIMARY KEY, "destinationId" TEXT NOT NULL REFERENCES "Destination"("id") ON DELETE RESTRICT,
 "version" INTEGER NOT NULL, "state" TEXT NOT NULL, "definition" JSONB NOT NULL,
 "authorId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("destinationId","id"), UNIQUE ("destinationId","version")
);
ALTER TABLE "Destination" ADD CONSTRAINT "Destination_own_publication_fk" FOREIGN KEY ("id","publishedRevisionId") REFERENCES "DestinationRevision"("destinationId","id") ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE TABLE "PublishedDestinationPlace" (
 "destinationId" TEXT NOT NULL, "revisionId" TEXT NOT NULL, "placeId" TEXT NOT NULL REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 "role" TEXT NOT NULL CHECK ("role" IN ('COUNTRY','REGION','CITY','NEARBY_CITY')), PRIMARY KEY ("destinationId","placeId","role"),
 FOREIGN KEY ("destinationId","revisionId") REFERENCES "DestinationRevision"("destinationId","id") ON DELETE RESTRICT
);
CREATE INDEX "PublishedDestinationPlace_placeId_role_idx" ON "PublishedDestinationPlace"("placeId","role");
CREATE INDEX "PublishedDestinationPlace_destinationId_revisionId_idx" ON "PublishedDestinationPlace"("destinationId","revisionId");
CREATE TABLE "PublishedStayPlace" (
 "sourceId" TEXT NOT NULL, "revisionId" TEXT NOT NULL, "placeId" TEXT NOT NULL REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 PRIMARY KEY ("sourceId","placeId"), FOREIGN KEY ("sourceId","revisionId") REFERENCES "AccommodationRevision"("accommodationId","id") ON DELETE RESTRICT
);
CREATE TABLE "PublishedSouvenirPlace" (
 "sourceId" TEXT NOT NULL, "revisionId" TEXT NOT NULL, "placeId" TEXT NOT NULL REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 PRIMARY KEY ("sourceId","placeId"), FOREIGN KEY ("sourceId","revisionId") REFERENCES "ProductRevision"("productId","id") ON DELETE RESTRICT
);
CREATE TABLE "PublishedNarrativePlace" (
 "sourceId" TEXT NOT NULL, "revisionId" TEXT NOT NULL, "placeId" TEXT NOT NULL REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 PRIMARY KEY ("sourceId","placeId"), FOREIGN KEY ("sourceId","revisionId") REFERENCES "NarrativeRevision"("narrativeId","id") ON DELETE RESTRICT
);
CREATE TABLE "PublishedTourPlace" (
 "sourceId" TEXT NOT NULL, "revisionVersion" INTEGER NOT NULL, "placeId" TEXT NOT NULL REFERENCES "TravelPlace"("id") ON DELETE RESTRICT,
 PRIMARY KEY ("sourceId","placeId"), FOREIGN KEY ("sourceId","revisionVersion") REFERENCES "ContentRevision"("contentId","version") ON DELETE RESTRICT
);
CREATE INDEX "PublishedStayPlace_placeId_idx" ON "PublishedStayPlace"("placeId");
CREATE INDEX "PublishedStayPlace_sourceId_revisionId_idx" ON "PublishedStayPlace"("sourceId","revisionId");
CREATE INDEX "PublishedSouvenirPlace_placeId_idx" ON "PublishedSouvenirPlace"("placeId");
CREATE INDEX "PublishedSouvenirPlace_sourceId_revisionId_idx" ON "PublishedSouvenirPlace"("sourceId","revisionId");
CREATE INDEX "PublishedNarrativePlace_placeId_idx" ON "PublishedNarrativePlace"("placeId");
CREATE INDEX "PublishedNarrativePlace_sourceId_revisionId_idx" ON "PublishedNarrativePlace"("sourceId","revisionId");
CREATE INDEX "PublishedTourPlace_placeId_idx" ON "PublishedTourPlace"("placeId");
CREATE INDEX "PublishedTourPlace_sourceId_revisionVersion_idx" ON "PublishedTourPlace"("sourceId","revisionVersion");
ALTER TABLE "SouvenirProfile" ADD COLUMN "destinationPlaceIds" TEXT[] NOT NULL DEFAULT '{}';
-- Match the existing immutable revision policy at the database boundary.
CREATE FUNCTION destination_revision_immutable() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Destination revisions are immutable'; END $$;
CREATE TRIGGER "DestinationRevision_immutable" BEFORE UPDATE OR DELETE ON "DestinationRevision" FOR EACH ROW EXECUTE FUNCTION destination_revision_immutable();
