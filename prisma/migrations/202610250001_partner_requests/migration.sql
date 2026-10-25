-- Additive curated cooperation. No historical product, review, order or user is rewritten.
BEGIN;
CREATE TABLE "PartnerProfile" (
 id TEXT PRIMARY KEY,"ownerId" TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 state TEXT NOT NULL DEFAULT 'DRAFT' CHECK(state IN ('DRAFT','APPROVED','PUBLISHED','SUSPENDED','ARCHIVED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version BETWEEN 1 AND 2147483646),slug TEXT UNIQUE,"publishedRevisionId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "PartnerChannel" (
 "partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 channel TEXT NOT NULL CHECK(channel IN ('JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP','TOURS','STAYS')),
 PRIMARY KEY("partnerId",channel)
);
CREATE TABLE "PartnerSubmission" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 kind TEXT NOT NULL CHECK(kind IN ('GOODS','SERVICE')),
 state TEXT NOT NULL DEFAULT 'DRAFT' CHECK(state IN ('DRAFT','SUBMITTED','IN_REVIEW','NEEDS_CHANGES','READY_FOR_ELI','APPROVED','REJECTED','WITHDRAWN')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version BETWEEN 1 AND 2147483646),"currentRevisionId" TEXT,"approvedRevisionId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK((state='APPROVED')=("approvedRevisionId" IS NOT NULL)),
 CHECK("approvedRevisionId" IS NULL OR "approvedRevisionId"="currentRevisionId")
);
CREATE TABLE "PartnerGoodsDefinition" (id TEXT PRIMARY KEY,definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'));
CREATE TABLE "PartnerServiceDefinition" (id TEXT PRIMARY KEY,definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'));
CREATE TABLE "PartnerSubmissionRevision" (
 id TEXT PRIMARY KEY,"submissionId" TEXT NOT NULL REFERENCES "PartnerSubmission"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 2147483646),kind TEXT NOT NULL CHECK(kind IN ('GOODS','SERVICE')),
 definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object' AND definition->>'kind'=kind),
 "goodsId" TEXT UNIQUE REFERENCES "PartnerGoodsDefinition"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "serviceId" TEXT UNIQUE REFERENCES "PartnerServiceDefinition"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("submissionId",revision),UNIQUE("submissionId",id),
 CHECK((kind='GOODS' AND "goodsId" IS NOT NULL AND "serviceId" IS NULL) OR (kind='SERVICE' AND "serviceId" IS NOT NULL AND "goodsId" IS NULL))
);
ALTER TABLE "PartnerSubmission" ADD FOREIGN KEY(id,"currentRevisionId") REFERENCES "PartnerSubmissionRevision"("submissionId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "PartnerSubmission" ADD FOREIGN KEY(id,"approvedRevisionId") REFERENCES "PartnerSubmissionRevision"("submissionId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE TABLE "PartnerProfileRevision" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 2147483646),definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'),
 "approvedSubmissionRevisionId" TEXT NOT NULL UNIQUE REFERENCES "PartnerSubmissionRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("partnerId",version),UNIQUE("partnerId",id)
);
ALTER TABLE "PartnerProfile" ADD FOREIGN KEY(id,"publishedRevisionId") REFERENCES "PartnerProfileRevision"("partnerId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE TABLE "PartnerReviewEvent" (
 id TEXT PRIMARY KEY,"submissionId" TEXT NOT NULL REFERENCES "PartnerSubmission"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "revisionId" TEXT NOT NULL,version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 2147483646),
 action TEXT NOT NULL CHECK(action IN ('SAVE','SUBMIT','START_REVIEW','REQUEST_CHANGES','READY_FOR_ELI','APPROVE','REJECT','WITHDRAW')),
 state TEXT NOT NULL CHECK(state IN ('DRAFT','SUBMITTED','IN_REVIEW','NEEDS_CHANGES','READY_FOR_ELI','APPROVED','REJECTED','WITHDRAWN')),
 reason TEXT CHECK(reason IS NULL OR length(reason) BETWEEN 1 AND 2000),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("submissionId","revisionId") REFERENCES "PartnerSubmissionRevision"("submissionId",id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 UNIQUE("submissionId",version)
);
CREATE TABLE "PartnerCommand" (
 id TEXT PRIMARY KEY,"actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 "submissionId" TEXT NOT NULL REFERENCES "PartnerSubmission"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 result JSONB NOT NULL CHECK(jsonb_typeof(result)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("actorId","requestKey")
);
CREATE INDEX "PartnerProfile_state_id_idx" ON "PartnerProfile"(state,id);
CREATE INDEX "PartnerChannel_channel_partnerId_idx" ON "PartnerChannel"(channel,"partnerId");
CREATE INDEX "PartnerSubmission_partnerId_createdAt_id_idx" ON "PartnerSubmission"("partnerId","createdAt",id);
CREATE INDEX "PartnerSubmission_state_updatedAt_id_idx" ON "PartnerSubmission"(state,"updatedAt",id);
CREATE INDEX "PartnerSubmissionRevision_actorId_idx" ON "PartnerSubmissionRevision"("actorId");
CREATE INDEX "PartnerProfileRevision_actorId_idx" ON "PartnerProfileRevision"("actorId");
CREATE INDEX "PartnerReviewEvent_actorId_idx" ON "PartnerReviewEvent"("actorId");
CREATE INDEX "PartnerCommand_submissionId_idx" ON "PartnerCommand"("submissionId");
CREATE FUNCTION partner_history_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Partner history is append-only'; END; $$;
CREATE TRIGGER partner_goods_immutable BEFORE UPDATE OR DELETE ON "PartnerGoodsDefinition" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE TRIGGER partner_service_immutable BEFORE UPDATE OR DELETE ON "PartnerServiceDefinition" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE TRIGGER partner_revision_immutable BEFORE UPDATE OR DELETE ON "PartnerSubmissionRevision" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE TRIGGER partner_profile_revision_immutable BEFORE UPDATE OR DELETE ON "PartnerProfileRevision" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE TRIGGER partner_review_immutable BEFORE UPDATE OR DELETE ON "PartnerReviewEvent" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE TRIGGER partner_command_immutable BEFORE UPDATE OR DELETE ON "PartnerCommand" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE FUNCTION partner_identity_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='PartnerProfile' THEN
  IF NEW."ownerId" IS DISTINCT FROM OLD."ownerId" THEN RAISE EXCEPTION 'Immutable partner owner'; END IF;
 ELSE
  IF NEW."partnerId" IS DISTINCT FROM OLD."partnerId" OR NEW.kind IS DISTINCT FROM OLD.kind THEN RAISE EXCEPTION 'Immutable submission identity'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER partner_owner_immutable BEFORE UPDATE ON "PartnerProfile" FOR EACH ROW EXECUTE FUNCTION partner_identity_immutable();
CREATE TRIGGER partner_submission_identity BEFORE UPDATE ON "PartnerSubmission" FOR EACH ROW EXECUTE FUNCTION partner_identity_immutable();
CREATE FUNCTION partner_revision_kind() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "PartnerSubmission" WHERE id=NEW."submissionId" AND kind=NEW.kind) THEN RAISE EXCEPTION 'Submission kind mismatch'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER partner_revision_kind BEFORE INSERT ON "PartnerSubmissionRevision" FOR EACH ROW EXECUTE FUNCTION partner_revision_kind();
CREATE FUNCTION partner_submission_complete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM "PartnerSubmission" WHERE id=NEW.id AND "currentRevisionId" IS NULL) THEN RAISE EXCEPTION 'Submission revision required'; END IF;
 RETURN NULL;
END; $$;
CREATE CONSTRAINT TRIGGER partner_submission_complete AFTER INSERT OR UPDATE ON "PartnerSubmission" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION partner_submission_complete();
COMMIT;
