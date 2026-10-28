BEGIN;
CREATE TABLE "PartnerEvidence" (
 id TEXT PRIMARY KEY,"submissionId" TEXT NOT NULL REFERENCES "PartnerSubmission"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "uploaderId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),
 state TEXT NOT NULL DEFAULT 'QUARANTINED' CHECK(state IN ('QUARANTINED','CLEARED','REJECTED','PURGE_PENDING','PURGED')),
 mime TEXT NOT NULL CHECK(mime IN ('image/jpeg','image/png','image/webp','application/pdf')),
 extension TEXT NOT NULL CHECK(extension IN ('jpg','png','webp','pdf')),
 size INTEGER NOT NULL CHECK(size BETWEEN 4 AND 10485760),"bodyHash" TEXT NOT NULL CHECK("bodyHash" ~ '^[a-f0-9]{64}$'),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("uploaderId","requestKey")
);
CREATE INDEX "PartnerEvidence_submissionId_state_idx" ON "PartnerEvidence"("submissionId",state);
CREATE INDEX "PartnerEvidence_state_createdAt_id_idx" ON "PartnerEvidence"(state,"createdAt",id);
CREATE TABLE "PartnerAssessmentRequest" (
 id TEXT PRIMARY KEY,"submissionId" TEXT NOT NULL REFERENCES "PartnerSubmission"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "revisionId" TEXT NOT NULL UNIQUE,kind TEXT NOT NULL CHECK(kind IN ('GOODS','SERVICE')),
 state TEXT NOT NULL DEFAULT 'REQUESTED' CHECK(state IN ('REQUESTED','CONTACT_REQUIRED','ARRANGED','SAMPLE_RECEIVED','EXPERIENCE_CONFIRMED','UNDER_REVIEW','COMPLETED','DECLINED','CANCELED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version BETWEEN 1 AND 2147483646),instructions JSONB,
 "createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("submissionId","revisionId") REFERENCES "PartnerSubmissionRevision"("submissionId",id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 CHECK(instructions IS NULL OR jsonb_typeof(instructions)='object'),
 CHECK((kind='GOODS' AND state<>'EXPERIENCE_CONFIRMED') OR (kind='SERVICE' AND state<>'SAMPLE_RECEIVED')),
 CHECK(kind<>'SERVICE' OR instructions IS NULL OR instructions->>'mode'='CONTACT')
);
CREATE INDEX "PartnerAssessmentRequest_submissionId_idx" ON "PartnerAssessmentRequest"("submissionId");
CREATE UNIQUE INDEX "PartnerAssessmentRequest_submissionId_revisionId_key" ON "PartnerAssessmentRequest"("submissionId","revisionId");
CREATE INDEX "PartnerAssessmentRequest_createdById_idx" ON "PartnerAssessmentRequest"("createdById");
CREATE INDEX "PartnerAssessmentRequest_state_updatedAt_id_idx" ON "PartnerAssessmentRequest"(state,"updatedAt",id);
CREATE TABLE "PartnerAssessmentEvent" (
 id TEXT PRIMARY KEY,"requestId" TEXT NOT NULL REFERENCES "PartnerAssessmentRequest"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 2147483646),state TEXT NOT NULL CHECK(state IN ('REQUESTED','CONTACT_REQUIRED','ARRANGED','SAMPLE_RECEIVED','EXPERIENCE_CONFIRMED','UNDER_REVIEW','COMPLETED','DECLINED','CANCELED')),
 reason TEXT CHECK(reason IS NULL OR length(reason) BETWEEN 1 AND 2000),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE("requestId",version)
);
CREATE INDEX "PartnerAssessmentEvent_actorId_idx" ON "PartnerAssessmentEvent"("actorId");
CREATE FUNCTION partner_private_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='PartnerEvidence' THEN
  IF (to_jsonb(NEW)-'state') IS DISTINCT FROM (to_jsonb(OLD)-'state') THEN RAISE EXCEPTION 'Immutable evidence identity'; END IF;
 ELSE
  IF NEW."submissionId" IS DISTINCT FROM OLD."submissionId" OR NEW."revisionId" IS DISTINCT FROM OLD."revisionId" OR NEW.kind IS DISTINCT FROM OLD.kind OR NEW."createdById" IS DISTINCT FROM OLD."createdById" THEN RAISE EXCEPTION 'Immutable assessment identity'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER partner_evidence_identity BEFORE UPDATE ON "PartnerEvidence" FOR EACH ROW EXECUTE FUNCTION partner_private_identity();
CREATE TRIGGER partner_assessment_identity BEFORE UPDATE ON "PartnerAssessmentRequest" FOR EACH ROW EXECUTE FUNCTION partner_private_identity();

-- Narrow redaction exception: only a deleted owner's pending authenticated deletion request.
-- IDs, attribution and financial records stay intact. No migration-time data mutation.
CREATE OR REPLACE FUNCTION partner_history_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE owner_id TEXT; permitted BOOLEAN:=false;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF TG_TABLE_NAME='PartnerSubmissionRevision' THEN
   SELECT p."ownerId" INTO owner_id FROM "PartnerSubmission" s JOIN "PartnerProfile" p ON p.id=s."partnerId" WHERE s.id=OLD."submissionId";
   permitted:=NEW.definition=jsonb_build_object('kind',OLD.kind,'redacted',true) AND (to_jsonb(NEW)-'definition')=(to_jsonb(OLD)-'definition');
  ELSIF TG_TABLE_NAME IN ('PartnerGoodsDefinition','PartnerServiceDefinition') THEN
   SELECT p."ownerId" INTO owner_id FROM "PartnerSubmissionRevision" r JOIN "PartnerSubmission" s ON s.id=r."submissionId" JOIN "PartnerProfile" p ON p.id=s."partnerId" WHERE (TG_TABLE_NAME='PartnerGoodsDefinition' AND r."goodsId"=OLD.id) OR (TG_TABLE_NAME='PartnerServiceDefinition' AND r."serviceId"=OLD.id);
   permitted:=NEW.definition='{"redacted":true}'::jsonb AND (to_jsonb(NEW)-'definition')=(to_jsonb(OLD)-'definition');
  ELSIF TG_TABLE_NAME='PartnerProfileRevision' THEN
   SELECT "ownerId" INTO owner_id FROM "PartnerProfile" WHERE id=OLD."partnerId";
   permitted:=NEW.definition='{"redacted":true}'::jsonb AND (to_jsonb(NEW)-'definition')=(to_jsonb(OLD)-'definition');
  ELSIF TG_TABLE_NAME='PartnerReviewEvent' THEN
   SELECT p."ownerId" INTO owner_id FROM "PartnerSubmission" s JOIN "PartnerProfile" p ON p.id=s."partnerId" WHERE s.id=OLD."submissionId";
   permitted:=NEW.reason IS NULL AND (to_jsonb(NEW)-'reason')=(to_jsonb(OLD)-'reason');
  ELSIF TG_TABLE_NAME='PartnerAssessmentEvent' THEN
   SELECT p."ownerId" INTO owner_id FROM "PartnerAssessmentRequest" r JOIN "PartnerSubmission" s ON s.id=r."submissionId" JOIN "PartnerProfile" p ON p.id=s."partnerId" WHERE r.id=OLD."requestId";
   permitted:=NEW.reason IS NULL AND (to_jsonb(NEW)-'reason')=(to_jsonb(OLD)-'reason');
  END IF;
  IF permitted AND EXISTS(SELECT 1 FROM users u JOIN "DataRequest" d ON d."userId"=u.id WHERE u.id=owner_id AND u."deletedAt" IS NOT NULL AND d.kind='DELETE' AND d.status='PENDING') THEN RETURN NEW; END IF;
 END IF;
 RAISE EXCEPTION 'Partner history is append-only';
END; $$;
CREATE TRIGGER partner_assessment_event_immutable BEFORE UPDATE OR DELETE ON "PartnerAssessmentEvent" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
COMMIT;
