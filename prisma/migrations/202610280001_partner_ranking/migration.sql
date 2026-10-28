-- Additive only. No scoring policy, winner, approval or sale is seeded.
ALTER TABLE "PublicReadVersion" DROP CONSTRAINT "PublicReadVersion_source_check";
ALTER TABLE "PublicReadVersion" ADD CONSTRAINT "PublicReadVersion_source_check" CHECK(source IN ('taxonomy:fa:JEWELI','taxonomy:fa:TRAVEL_SHOP','taxonomy:fa:SOUVENIR_SHOP','destination-menu:fa','contact:fa','partners:fa','partner-ranking:JEWELI','partner-ranking:TRAVEL_SHOP','partner-ranking:SOUVENIR_SHOP','partner-ranking:TOURS','partner-ranking:STAYS'));
CREATE TABLE "RankingPolicyRevision" (
 id TEXT PRIMARY KEY,scope TEXT NOT NULL CHECK(scope IN ('REAL','TEST_ONLY')),
 cohort TEXT NOT NULL CHECK(cohort IN ('JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP','TOURS','STAYS')),
 state TEXT NOT NULL DEFAULT 'DRAFT' CHECK(state IN ('DRAFT','APPROVED','ACTIVE','WITHDRAWN')),
 definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object' AND definition->>'scope'=scope AND definition->>'cohort'=cohort),
 version INT NOT NULL DEFAULT 1 CHECK(version>0),"createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 "approvedById" TEXT REFERENCES users(id) ON DELETE RESTRICT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 "changedXid" BIGINT NOT NULL DEFAULT txid_current(),UNIQUE(id,scope,cohort),
 CHECK(state='DRAFT' AND "approvedById" IS NULL OR state<>'DRAFT' AND "approvedById" IS NOT NULL)
);
CREATE UNIQUE INDEX "RankingPolicy_one_active" ON "RankingPolicyRevision"(scope,cohort) WHERE state='ACTIVE';
CREATE INDEX "RankingPolicy_scope_state" ON "RankingPolicyRevision"(scope,cohort,state,id);
CREATE INDEX "RankingPolicy_creator" ON "RankingPolicyRevision"("createdById");
CREATE INDEX "RankingPolicy_approver" ON "RankingPolicyRevision"("approvedById");
CREATE TABLE "RankingPolicyEvent" (
 id TEXT PRIMARY KEY,"policyId" TEXT NOT NULL REFERENCES "RankingPolicyRevision"(id) ON DELETE RESTRICT,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"requestKey" TEXT NOT NULL,"payloadHash" TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('DRAFT','APPROVED','ACTIVE','WITHDRAWN')),version INT NOT NULL CHECK(version>0),
 reason TEXT NOT NULL,result JSONB NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),"createdXid" BIGINT NOT NULL DEFAULT txid_current(),
 UNIQUE("actorId","requestKey"),UNIQUE("policyId",version)
);
CREATE INDEX "RankingPolicyEvent_policy" ON "RankingPolicyEvent"("policyId","createdAt");
CREATE TABLE "PartnerRankingSnapshot" (
 id TEXT PRIMARY KEY,"policyId" TEXT NOT NULL,scope TEXT NOT NULL,cohort TEXT NOT NULL,
 "fromTime" TIMESTAMP(3) NOT NULL,cutoff TIMESTAMP(3) NOT NULL CHECK("fromTime"<cutoff),
 digest TEXT NOT NULL CHECK(length(digest)=64),summary JSONB NOT NULL,"createdXid" BIGINT NOT NULL DEFAULT txid_current(),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 FOREIGN KEY("policyId",scope,cohort) REFERENCES "RankingPolicyRevision"(id,scope,cohort) ON DELETE RESTRICT,
 UNIQUE("policyId",cutoff,digest),UNIQUE(id,scope,cohort)
);
CREATE INDEX "PartnerRankingSnapshot_scope" ON "PartnerRankingSnapshot"(scope,cohort,cutoff,id);
CREATE TABLE "PartnerRankingEntry" (
 "snapshotId" TEXT NOT NULL REFERENCES "PartnerRankingSnapshot"(id) ON DELETE RESTRICT,
 "partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,"profileRevisionId" TEXT NOT NULL,
 position INT NOT NULL CHECK(position>0),"scoreBps" INT NOT NULL CHECK("scoreBps" BETWEEN 0 AND 10000),
 "sourceDigest" TEXT NOT NULL CHECK(length("sourceDigest")=64),facts JSONB NOT NULL,explanation JSONB NOT NULL,
 PRIMARY KEY("snapshotId","partnerId"),UNIQUE("snapshotId",position),
 FOREIGN KEY("partnerId","profileRevisionId") REFERENCES "PartnerProfileRevision"("partnerId",id) ON DELETE RESTRICT
);
CREATE INDEX "PartnerRankingEntry_partner" ON "PartnerRankingEntry"("partnerId");
CREATE INDEX "PartnerRankingEntry_profile" ON "PartnerRankingEntry"("profileRevisionId");
CREATE TABLE "PartnerRankingHead" (
 scope TEXT NOT NULL,cohort TEXT NOT NULL,"snapshotId" TEXT NOT NULL UNIQUE,
 PRIMARY KEY(scope,cohort),UNIQUE("snapshotId",scope,cohort),FOREIGN KEY("snapshotId",scope,cohort) REFERENCES "PartnerRankingSnapshot"(id,scope,cohort) ON DELETE RESTRICT
);
CREATE FUNCTION ranking_immutable() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'RANKING_IMMUTABLE'; END $$;
CREATE TRIGGER ranking_event_immutable BEFORE UPDATE OR DELETE ON "RankingPolicyEvent" FOR EACH ROW EXECUTE FUNCTION ranking_immutable();
CREATE TRIGGER ranking_snapshot_immutable BEFORE UPDATE OR DELETE ON "PartnerRankingSnapshot" FOR EACH ROW EXECUTE FUNCTION ranking_immutable();
CREATE TRIGGER ranking_entry_immutable BEFORE UPDATE OR DELETE ON "PartnerRankingEntry" FOR EACH ROW EXECUTE FUNCTION ranking_immutable();
CREATE FUNCTION ranking_policy_transition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'RANKING_IMMUTABLE'; END IF;
 IF NEW.id<>OLD.id OR NEW.definition<>OLD.definition OR NEW.scope<>OLD.scope OR NEW.cohort<>OLD.cohort OR NEW."createdById"<>OLD."createdById" OR NEW."createdAt"<>OLD."createdAt" OR NEW.version<>OLD.version+1
  OR NOT(OLD.state='DRAFT' AND NEW.state='APPROVED' OR OLD.state='APPROVED' AND NEW.state IN ('ACTIVE','WITHDRAWN') OR OLD.state='ACTIVE' AND NEW.state='WITHDRAWN')
  OR (OLD."approvedById" IS NOT NULL AND NEW."approvedById" IS DISTINCT FROM OLD."approvedById") THEN RAISE EXCEPTION 'INVALID_RANKING_POLICY_TRANSITION'; END IF;
 NEW."changedXid":=txid_current();RETURN NEW;
END $$;
CREATE TRIGGER ranking_policy_transition BEFORE UPDATE OR DELETE ON "RankingPolicyRevision" FOR EACH ROW EXECUTE FUNCTION ranking_policy_transition();
CREATE FUNCTION ranking_policy_journal() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "RankingPolicyEvent" e WHERE e."policyId"=NEW.id AND e.version=NEW.version AND e.action=NEW.state AND e."createdXid"=NEW."changedXid") THEN RAISE EXCEPTION 'RANKING_EVENT_REQUIRED'; END IF;RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER ranking_policy_journal AFTER INSERT OR UPDATE ON "RankingPolicyRevision" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ranking_policy_journal();
CREATE FUNCTION ranking_entry_sealed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "PartnerRankingSnapshot" s WHERE s.id=NEW."snapshotId" AND s."createdXid"=txid_current()) THEN RAISE EXCEPTION 'RANKING_SNAPSHOT_SEALED'; END IF;RETURN NEW;
END $$;
CREATE TRIGGER ranking_entry_sealed BEFORE INSERT ON "PartnerRankingEntry" FOR EACH ROW EXECUTE FUNCTION ranking_entry_sealed();
CREATE FUNCTION ranking_head_active() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "PartnerRankingSnapshot" s JOIN "RankingPolicyRevision" p ON p.id=s."policyId" WHERE s.id=NEW."snapshotId" AND p.state='ACTIVE') THEN RAISE EXCEPTION 'ACTIVE_POLICY_REQUIRED'; END IF;RETURN NEW;
END $$;
CREATE TRIGGER ranking_head_active BEFORE INSERT OR UPDATE ON "PartnerRankingHead" FOR EACH ROW EXECUTE FUNCTION ranking_head_active();
