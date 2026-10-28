BEGIN;
CREATE TABLE "ProtectionPolicyEvent" (
 id TEXT PRIMARY KEY,"policyRevisionId" TEXT NOT NULL REFERENCES "ProtectionPolicyRevision"(id) ON DELETE RESTRICT,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),
 "payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 action TEXT NOT NULL CHECK(action IN ('DRAFT','APPROVED','ACTIVE','RETIRED')),
 version INTEGER NOT NULL CHECK(version>0),reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 1000),
 result JSONB NOT NULL CHECK(jsonb_typeof(result)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 UNIQUE("actorId","requestKey"),UNIQUE("policyRevisionId",version)
);
CREATE INDEX "ProtectionPolicyEvent_policy_created_idx" ON "ProtectionPolicyEvent"("policyRevisionId","createdAt");
CREATE TRIGGER protection_policy_event_immutable BEFORE UPDATE OR DELETE ON "ProtectionPolicyEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
COMMIT;
