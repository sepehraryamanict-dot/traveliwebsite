-- Requires standard PostgreSQL pg_trgm and ICU English collation support.
-- Derived public data only; does not rewrite any source or private record.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE COLLATION IF NOT EXISTS traveli_search_en (provider=icu, locale='en', deterministic=true);
CREATE TABLE "PublicSearchDocument" (
 "sourceType" TEXT NOT NULL CHECK ("sourceType" IN ('content','product','narrative','destination','gallery')),
 "sourceId" TEXT NOT NULL,"sourceVersion" TEXT NOT NULL,
 kind TEXT NOT NULL CHECK (kind IN ('news','tours','pages','journeys','experiences','jeweli','travel-shop','souvenirs','gallery','destinations')),
 title TEXT NOT NULL,text TEXT NOT NULL,href TEXT NOT NULL,"publishedAt" TIMESTAMP(3),
 "normalizedTitle" TEXT NOT NULL,"normalizedText" TEXT NOT NULL,guard JSONB NOT NULL,
 "parentIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),
 PRIMARY KEY ("sourceType","sourceId")
);
CREATE INDEX "PublicSearchDocument_kind_publishedAt_sourceId_idx" ON "PublicSearchDocument" (kind,"publishedAt" DESC,"sourceId");
CREATE INDEX "PublicSearchDocument_title_trgm_idx" ON "PublicSearchDocument" USING gin ("normalizedTitle" gin_trgm_ops);
CREATE INDEX "PublicSearchDocument_text_trgm_idx" ON "PublicSearchDocument" USING gin ("normalizedText" gin_trgm_ops);
-- An unbootstrapped index is unavailable, not a truthful empty search result.
CREATE TABLE "PublicSearchState" (id TEXT PRIMARY KEY CHECK (id='public-fa'),"initializedAt" TIMESTAMP(3) NOT NULL);
