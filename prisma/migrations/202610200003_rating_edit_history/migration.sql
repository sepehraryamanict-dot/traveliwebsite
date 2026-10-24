-- Approved owner editing with unlimited age and retained revision history.
-- No existing rating is updated and no past edit history is fabricated.
BEGIN;
CREATE TABLE "ProductRatingRevision" (
  "id" TEXT PRIMARY KEY,
  "ratingId" TEXT NOT NULL REFERENCES "ProductRating"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "version" INTEGER NOT NULL CHECK ("version" >= 1),
  "score" INTEGER NOT NULL CHECK ("score" BETWEEN 1 AND 5),
  "body" TEXT CHECK (char_length("body") <= 4000),
  "visibility" TEXT CHECK ("visibility" IN ('PUBLISHED','HIDDEN')),
  "kind" TEXT NOT NULL CHECK ("kind" IN ('BASELINE','EDIT','HIDE')),
  "sourceUpdatedAt" TIMESTAMP(3) NOT NULL,
  "recordedById" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
);
CREATE UNIQUE INDEX "ProductRatingRevision_ratingId_version_key" ON "ProductRatingRevision"("ratingId","version");
CREATE INDEX "ProductRatingRevision_recordedById_idx" ON "ProductRatingRevision"("recordedById");
CREATE FUNCTION reject_rating_revision_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'ProductRatingRevision is append-only';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER rating_revision_append_only BEFORE UPDATE OR DELETE ON "ProductRatingRevision"
FOR EACH ROW EXECUTE FUNCTION reject_rating_revision_mutation();
COMMIT;
