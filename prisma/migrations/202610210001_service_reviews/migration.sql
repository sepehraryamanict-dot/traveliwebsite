-- RRR-DEC-003/014/015. Additive only; no purchase data changes.
BEGIN;
CREATE TABLE "ServiceReview" (
 id TEXT PRIMARY KEY,
 "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "accommodationId" TEXT REFERENCES "Accommodation"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "contentId" TEXT REFERENCES "Content"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "narrativeId" TEXT REFERENCES "Narrative"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),
 body TEXT CHECK(char_length(body)<=4000),
 visibility TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK(visibility IN ('PUBLISHED','HIDDEN')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "ServiceReview_exactly_one_target" CHECK(num_nonnulls("accommodationId","contentId","narrativeId")=1)
);
CREATE UNIQUE INDEX "ServiceReview_userId_accommodationId_key" ON "ServiceReview"("userId","accommodationId");
CREATE UNIQUE INDEX "ServiceReview_userId_contentId_key" ON "ServiceReview"("userId","contentId");
CREATE UNIQUE INDEX "ServiceReview_userId_narrativeId_key" ON "ServiceReview"("userId","narrativeId");
CREATE INDEX "ServiceReview_accommodationId_visibility_createdAt_id_idx" ON "ServiceReview"("accommodationId",visibility,"createdAt",id);
CREATE INDEX "ServiceReview_contentId_visibility_createdAt_id_idx" ON "ServiceReview"("contentId",visibility,"createdAt",id);
CREATE INDEX "ServiceReview_narrativeId_visibility_createdAt_id_idx" ON "ServiceReview"("narrativeId",visibility,"createdAt",id);
CREATE TABLE "ServiceReviewRevision" (
 id TEXT PRIMARY KEY,
 "reviewId" TEXT NOT NULL REFERENCES "ServiceReview"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version>=1),score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),
 body TEXT CHECK(char_length(body)<=4000),visibility TEXT NOT NULL CHECK(visibility IN ('PUBLISHED','HIDDEN')),
 kind TEXT NOT NULL CHECK(kind IN ('BASELINE','EDIT','HIDE')),
 "sourceUpdatedAt" TIMESTAMP(3) NOT NULL,
 "recordedById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
);
CREATE UNIQUE INDEX "ServiceReviewRevision_reviewId_version_key" ON "ServiceReviewRevision"("reviewId",version);
CREATE INDEX "ServiceReviewRevision_recordedById_idx" ON "ServiceReviewRevision"("recordedById");
CREATE FUNCTION service_review_target_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_kind TEXT;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF (NEW.id,NEW."userId",NEW."accommodationId",NEW."contentId",NEW."narrativeId") IS DISTINCT FROM
     (OLD.id,OLD."userId",OLD."accommodationId",OLD."contentId",OLD."narrativeId") THEN
   RAISE EXCEPTION 'ServiceReview identity is immutable';
  END IF;
 END IF;
 IF NEW."contentId" IS NOT NULL THEN
  SELECT kind INTO target_kind FROM "Content" WHERE id=NEW."contentId" FOR SHARE;
  IF target_kind IS DISTINCT FROM 'tours' THEN RAISE EXCEPTION 'ServiceReview requires a tour'; END IF;
 END IF;
 IF NEW."narrativeId" IS NOT NULL THEN
  SELECT kind::text INTO target_kind FROM "Narrative" WHERE id=NEW."narrativeId" FOR SHARE;
  IF target_kind IS DISTINCT FROM 'EXPERIENCE' THEN RAISE EXCEPTION 'ServiceReview requires an experience'; END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER service_review_target_guard BEFORE INSERT OR UPDATE ON "ServiceReview" FOR EACH ROW EXECUTE FUNCTION service_review_target_guard();
CREATE FUNCTION service_review_content_kind_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.kind IS DISTINCT FROM OLD.kind AND EXISTS(SELECT 1 FROM "ServiceReview" WHERE "contentId"=OLD.id) THEN
  RAISE EXCEPTION 'Reviewed tour kind is immutable';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER service_review_content_kind_guard BEFORE UPDATE OF kind ON "Content" FOR EACH ROW EXECUTE FUNCTION service_review_content_kind_guard();
-- Narrative kind already has stronger immutable-identity protection (202610130001).
CREATE FUNCTION service_review_revision_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF OLD.body IS NOT NULL AND NEW.body IS NULL
    AND (to_jsonb(NEW)-'body')=(to_jsonb(OLD)-'body')
    AND EXISTS(SELECT 1 FROM "ServiceReview" r JOIN users u ON u.id=r."userId"
     JOIN "DataRequest" d ON d."userId"=u.id
     WHERE r.id=OLD."reviewId" AND u."deletedAt" IS NOT NULL AND d.kind='DELETE' AND d.status='PENDING') THEN RETURN NEW;
  END IF;
 END IF;
 RAISE EXCEPTION 'ServiceReviewRevision is append-only';
END;
$$;
CREATE TRIGGER service_review_revision_guard BEFORE UPDATE OR DELETE ON "ServiceReviewRevision" FOR EACH ROW EXECUTE FUNCTION service_review_revision_guard();
COMMIT;
