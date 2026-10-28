-- Additive four-page editorial governance. No purchase/cart/review data rewritten.
BEGIN;
CREATE TABLE "EvaluationProfile" (
 id TEXT PRIMARY KEY,"categoryId" TEXT NOT NULL UNIQUE REFERENCES "ProductCategory"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'),
 "createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "publishedRevisionId" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "EvaluationProfileRevision" (
 id TEXT PRIMARY KEY,"profileId" TEXT NOT NULL REFERENCES "EvaluationProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version>=1),definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'),
 state TEXT NOT NULL CHECK(state IN ('SAVED','PUBLISHED','ARCHIVED')),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("profileId",version),UNIQUE("profileId",id)
);
ALTER TABLE "EvaluationProfile" ADD FOREIGN KEY(id,"publishedRevisionId") REFERENCES "EvaluationProfileRevision"("profileId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE TABLE "ProductEditorial" (
 id TEXT PRIMARY KEY,"productId" TEXT NOT NULL REFERENCES "Product"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 kind TEXT NOT NULL CHECK(kind IN ('EVALUATION','MEDIA','CLAIM')),version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'),
 "createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "publishedRevisionId" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "ProductEditorialRevision" (
 id TEXT PRIMARY KEY,"recordId" TEXT NOT NULL REFERENCES "ProductEditorial"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version>=1),definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'),
 state TEXT NOT NULL CHECK(state IN ('SAVED','PUBLISHED','ARCHIVED')),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "profileRevisionId" TEXT REFERENCES "EvaluationProfileRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "evaluationRevisionId" TEXT REFERENCES "ProductEditorialRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("recordId",version),UNIQUE("recordId",id)
);
ALTER TABLE "ProductEditorial" ADD FOREIGN KEY(id,"publishedRevisionId") REFERENCES "ProductEditorialRevision"("recordId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE INDEX "EvaluationProfile_createdById_idx" ON "EvaluationProfile"("createdById");
CREATE INDEX "EvaluationProfileRevision_actorId_idx" ON "EvaluationProfileRevision"("actorId");
CREATE INDEX "ProductEditorial_productId_kind_idx" ON "ProductEditorial"("productId",kind);
CREATE INDEX "ProductEditorial_createdById_idx" ON "ProductEditorial"("createdById");
CREATE INDEX "ProductEditorialRevision_actorId_idx" ON "ProductEditorialRevision"("actorId");
CREATE INDEX "ProductEditorialRevision_profileRevisionId_idx" ON "ProductEditorialRevision"("profileRevisionId");
CREATE INDEX "ProductEditorialRevision_evaluationRevisionId_idx" ON "ProductEditorialRevision"("evaluationRevisionId");
CREATE FUNCTION editorial_revision_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Editorial revisions are append-only'; END; $$;
CREATE TRIGGER editorial_revision_immutable BEFORE UPDATE OR DELETE ON "ProductEditorialRevision" FOR EACH ROW EXECUTE FUNCTION editorial_revision_append_only();
CREATE TRIGGER evaluation_profile_revision_immutable BEFORE UPDATE OR DELETE ON "EvaluationProfileRevision" FOR EACH ROW EXECUTE FUNCTION editorial_revision_append_only();
CREATE FUNCTION editorial_target_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_store TEXT; publication_state TEXT;
BEGIN
 IF TG_TABLE_NAME='EvaluationProfile' THEN
  IF TG_OP='UPDATE' AND (NEW.id,NEW."categoryId",NEW."createdById") IS DISTINCT FROM (OLD.id,OLD."categoryId",OLD."createdById") THEN RAISE EXCEPTION 'Immutable profile identity'; END IF;
  SELECT storefront::text INTO target_store FROM "ProductCategory" WHERE id=NEW."categoryId" FOR SHARE;
  IF NEW."publishedRevisionId" IS NOT NULL THEN SELECT state INTO publication_state FROM "EvaluationProfileRevision" WHERE id=NEW."publishedRevisionId" AND "profileId"=NEW.id; END IF;
 ELSE
  IF TG_OP='UPDATE' AND (NEW.id,NEW."productId",NEW.kind,NEW."createdById") IS DISTINCT FROM (OLD.id,OLD."productId",OLD.kind,OLD."createdById") THEN RAISE EXCEPTION 'Immutable editorial identity'; END IF;
  SELECT storefront::text INTO target_store FROM "Product" WHERE id=NEW."productId" FOR SHARE;
  IF NEW."publishedRevisionId" IS NOT NULL THEN SELECT state INTO publication_state FROM "ProductEditorialRevision" WHERE id=NEW."publishedRevisionId" AND "recordId"=NEW.id; END IF;
 END IF;
 IF target_store IS NULL OR target_store NOT IN ('TRAVEL_SHOP','SOUVENIR_SHOP') THEN RAISE EXCEPTION 'Editorial target must be retail'; END IF;
 IF NEW."publishedRevisionId" IS NOT NULL AND publication_state IS DISTINCT FROM 'PUBLISHED' THEN RAISE EXCEPTION 'Only a published revision can be public'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER evaluation_profile_identity BEFORE INSERT OR UPDATE ON "EvaluationProfile" FOR EACH ROW EXECUTE FUNCTION editorial_target_guard();
CREATE TRIGGER product_editorial_identity BEFORE INSERT OR UPDATE ON "ProductEditorial" FOR EACH ROW EXECUTE FUNCTION editorial_target_guard();
CREATE FUNCTION editorial_revision_links() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target "ProductEditorial"%ROWTYPE; referenced_record "ProductEditorial"%ROWTYPE;
BEGIN
 SELECT * INTO target FROM "ProductEditorial" WHERE id=NEW."recordId";
 IF target.kind IS DISTINCT FROM NEW.definition->>'kind' THEN RAISE EXCEPTION 'Editorial definition kind mismatch'; END IF;
 IF target.kind='EVALUATION' THEN
  IF NEW."profileRevisionId" IS NULL OR NEW."profileRevisionId" IS DISTINCT FROM NEW.definition->'input'->>'profileRevisionId' THEN RAISE EXCEPTION 'Evaluation requires real profile revision'; END IF;
 ELSIF NEW."profileRevisionId" IS NOT NULL THEN RAISE EXCEPTION 'Unexpected profile link'; END IF;
 IF NEW."evaluationRevisionId" IS NOT NULL THEN
  SELECT e.* INTO referenced_record FROM "ProductEditorial" e JOIN "ProductEditorialRevision" r ON r."recordId"=e.id WHERE r.id=NEW."evaluationRevisionId";
  IF target.kind<>'CLAIM' OR referenced_record.kind IS DISTINCT FROM 'EVALUATION' OR referenced_record."productId" IS DISTINCT FROM target."productId" THEN RAISE EXCEPTION 'Claim evaluation must be the same product'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER product_editorial_revision_links BEFORE INSERT ON "ProductEditorialRevision" FOR EACH ROW EXECUTE FUNCTION editorial_revision_links();
COMMIT;
