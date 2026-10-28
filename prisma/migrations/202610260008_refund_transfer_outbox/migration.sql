BEGIN;
CREATE TABLE "ProtectedRefundJob" (
 id TEXT PRIMARY KEY,"intentId" TEXT NOT NULL UNIQUE REFERENCES "ProtectedRefundIntent"(id) ON DELETE RESTRICT,
 provider TEXT NOT NULL CHECK(length(provider) BETWEEN 2 AND 120),"authorityRevisionId" TEXT NOT NULL REFERENCES "FinanceAuthorityRevision"(id) ON DELETE RESTRICT,
 state TEXT NOT NULL DEFAULT 'PENDING' CHECK(state IN ('PENDING','PROCESSING','RECONCILIATION_REQUIRED','SUCCEEDED','FAILED','BLOCKED','MANUAL_REVIEW')),
 "leaseToken" TEXT,"leaseUntil" TIMESTAMP(3),"nextAttemptAt" TIMESTAMP(3) NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP)
);
CREATE INDEX "ProtectedRefundJob_state_nextAttemptAt_idx" ON "ProtectedRefundJob"(state,"nextAttemptAt");
CREATE INDEX "ProtectedRefundJob_authorityRevisionId_idx" ON "ProtectedRefundJob"("authorityRevisionId");
CREATE TABLE "ProtectedRefundAttempt" (
 id TEXT PRIMARY KEY,"jobId" TEXT NOT NULL REFERENCES "ProtectedRefundJob"(id) ON DELETE RESTRICT,
 "leaseToken" TEXT NOT NULL UNIQUE,mode TEXT NOT NULL CHECK(mode IN ('REQUEST','LOOKUP')),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP)
);
CREATE INDEX "ProtectedRefundAttempt_jobId_createdAt_idx" ON "ProtectedRefundAttempt"("jobId","createdAt");
CREATE TABLE "ProtectedRefundProviderEvent" (
 id TEXT PRIMARY KEY,"jobId" TEXT NOT NULL REFERENCES "ProtectedRefundJob"(id) ON DELETE RESTRICT,
 provider TEXT NOT NULL,"eventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 outcome TEXT NOT NULL CHECK(outcome IN ('PROCESSING','SUCCEEDED','FAILED','NOT_FOUND')),
 payload JSONB NOT NULL CHECK(jsonb_typeof(payload)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE(provider,"eventId")
);
CREATE INDEX "ProtectedRefundProviderEvent_jobId_createdAt_idx" ON "ProtectedRefundProviderEvent"("jobId","createdAt");
CREATE FUNCTION protected_refund_job_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' OR (to_jsonb(NEW)-ARRAY['state','leaseToken','leaseUntil','nextAttemptAt','attempts','version','authorityRevisionId']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','leaseToken','leaseUntil','nextAttemptAt','attempts','version','authorityRevisionId']) THEN RAISE EXCEPTION 'refund job is immutable'; END IF;
 IF OLD.state IN ('SUCCEEDED','FAILED') AND NEW.state<>OLD.state THEN RAISE EXCEPTION 'TERMINAL_TRANSFER'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_refund_job_snapshot BEFORE UPDATE OR DELETE ON "ProtectedRefundJob" FOR EACH ROW EXECUTE FUNCTION protected_refund_job_snapshot();
CREATE TRIGGER protected_refund_attempt_immutable BEFORE UPDATE OR DELETE ON "ProtectedRefundAttempt" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER protected_refund_provider_event_immutable BEFORE UPDATE OR DELETE ON "ProtectedRefundProviderEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION protected_refund_job_proof() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.state='SUCCEEDED' AND (NOT EXISTS(SELECT 1 FROM "ProtectedRefundProviderEvent" WHERE "jobId"=NEW.id AND outcome='SUCCEEDED') OR NOT EXISTS(SELECT 1 FROM "LedgerTransaction" t JOIN "ProtectedRefundIntent" i ON i."orderId"=t."orderId" WHERE i.id=NEW."intentId" AND i.state='SUCCEEDED' AND t.kind='REFUND_SUCCEEDED' AND t."sourceKey"='refund-paid:'||NEW.id)) THEN RAISE EXCEPTION 'REFUND_PROVIDER_PROOF_REQUIRED'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER protected_refund_job_proof AFTER INSERT OR UPDATE ON "ProtectedRefundJob" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_refund_job_proof();
COMMIT;
