ALTER TABLE "Content" ADD COLUMN "tourDraft" JSONB, ADD COLUMN "publishedTour" JSONB;
ALTER TABLE "ContentRevision" ADD COLUMN "tourDefinition" JSONB;
