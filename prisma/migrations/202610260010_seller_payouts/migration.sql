BEGIN;
CREATE TABLE "SellerPayout" (
 id TEXT PRIMARY KEY,"allocationId" TEXT NOT NULL REFERENCES "SellerAllocation"(id) ON DELETE RESTRICT,
 "destinationId" TEXT NOT NULL REFERENCES "SettlementDestinationRevision"(id) ON DELETE RESTRICT,
 "controlVersion" INTEGER NOT NULL,"amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),currency CHAR(3) NOT NULL,
 provider TEXT NOT NULL,snapshot JSONB NOT NULL,"createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 state TEXT NOT NULL DEFAULT 'CANDIDATE' CHECK(state IN ('CANDIDATE','ELI_APPROVED','PROCESSING','RECONCILIATION_REQUIRED','SUCCEEDED','FAILED','BLOCKED','MANUAL_REVIEW')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 20),
 "leaseToken" TEXT,"leaseUntil" TIMESTAMP(3),"nextAttemptAt" TIMESTAMP(3) NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP)
);
CREATE INDEX "SellerPayout_state_nextAttemptAt_idx" ON "SellerPayout"(state,"nextAttemptAt");
CREATE INDEX "SellerPayout_allocationId_idx" ON "SellerPayout"("allocationId");
CREATE INDEX "SellerPayout_destinationId_idx" ON "SellerPayout"("destinationId");
CREATE INDEX "SellerPayout_createdById_idx" ON "SellerPayout"("createdById");
CREATE TABLE "SellerPayoutApproval" (
 "payoutId" TEXT PRIMARY KEY REFERENCES "SellerPayout"(id) ON DELETE RESTRICT,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,reason TEXT NOT NULL CHECK(length(reason) BETWEEN 5 AND 1000),
 "journalId" TEXT NOT NULL UNIQUE REFERENCES "LedgerTransaction"(id) ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP)
);
CREATE INDEX "SellerPayoutApproval_actorId_idx" ON "SellerPayoutApproval"("actorId");
CREATE TABLE "SellerPayoutAttempt" (
 id TEXT PRIMARY KEY,"payoutId" TEXT NOT NULL REFERENCES "SellerPayout"(id) ON DELETE RESTRICT,
 "leaseToken" TEXT NOT NULL UNIQUE,mode TEXT NOT NULL CHECK(mode IN ('REQUEST','LOOKUP')),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP)
);
CREATE INDEX "SellerPayoutAttempt_payoutId_createdAt_idx" ON "SellerPayoutAttempt"("payoutId","createdAt");
CREATE TABLE "SellerPayoutProviderEvent" (
 id TEXT PRIMARY KEY,"payoutId" TEXT NOT NULL REFERENCES "SellerPayout"(id) ON DELETE RESTRICT,
 provider TEXT NOT NULL,"eventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),outcome TEXT NOT NULL CHECK(outcome IN ('PROCESSING','SUCCEEDED','FAILED','NOT_FOUND')),
 payload JSONB NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE(provider,"eventId")
);
CREATE INDEX "SellerPayoutProviderEvent_payoutId_createdAt_idx" ON "SellerPayoutProviderEvent"("payoutId","createdAt");
CREATE TRIGGER seller_payout_approval_immutable BEFORE UPDATE OR DELETE ON "SellerPayoutApproval" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER seller_payout_attempt_immutable BEFORE UPDATE OR DELETE ON "SellerPayoutAttempt" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER seller_payout_event_immutable BEFORE UPDATE OR DELETE ON "SellerPayoutProviderEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION seller_payout_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' OR (to_jsonb(NEW)-ARRAY['state','version','attempts','leaseToken','leaseUntil','nextAttemptAt']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','version','attempts','leaseToken','leaseUntil','nextAttemptAt']) THEN RAISE EXCEPTION 'payout snapshot is immutable'; END IF;
 IF OLD.state IN ('SUCCEEDED','FAILED','BLOCKED') AND NEW.state<>OLD.state THEN RAISE EXCEPTION 'TERMINAL_TRANSFER'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER seller_payout_snapshot BEFORE UPDATE OR DELETE ON "SellerPayout" FOR EACH ROW EXECUTE FUNCTION seller_payout_snapshot();
CREATE FUNCTION seller_payout_proof() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE allocation "SellerAllocation"%ROWTYPE; approval "SellerPayoutApproval"%ROWTYPE;
BEGIN
 SELECT * INTO allocation FROM "SellerAllocation" WHERE id=NEW."allocationId";
 PERFORM 1 FROM "PhysicalOrder" WHERE id=allocation."orderId" FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM "SettlementDestinationRevision" d WHERE d.id=NEW."destinationId" AND d."partnerId"=allocation."partnerId" AND d.currency=NEW.currency) OR NEW.currency<>allocation.currency THEN RAISE EXCEPTION 'PAYOUT_DESTINATION_MISMATCH'; END IF;
 IF NEW.state<>'CANDIDATE' THEN
  SELECT * INTO approval FROM "SellerPayoutApproval" WHERE "payoutId"=NEW.id;
  IF approval."payoutId" IS NULL OR NOT EXISTS(SELECT 1 FROM "LedgerTransaction" t JOIN "LedgerEntry" e ON e."transactionId"=t.id WHERE t.id=approval."journalId" AND t.kind='PAYOUT_RESERVED' AND t."orderId"=allocation."orderId" AND e.account='PARTNER_INFLIGHT' AND e.direction='CREDIT' AND e."allocationId"=allocation.id AND e."amountMinor"=NEW."amountMinor") THEN RAISE EXCEPTION 'PAYOUT_APPROVAL_REQUIRED'; END IF;
 END IF;
 IF NEW.state='SUCCEEDED' AND (NOT EXISTS(SELECT 1 FROM "SellerPayoutProviderEvent" WHERE "payoutId"=NEW.id AND outcome='SUCCEEDED') OR NOT EXISTS(SELECT 1 FROM "LedgerTransaction" WHERE "orderId"=allocation."orderId" AND kind='PAYOUT_SUCCEEDED' AND "sourceKey"='payout-paid:'||NEW.id)) THEN RAISE EXCEPTION 'PAYOUT_PROVIDER_PROOF_REQUIRED'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER seller_payout_proof AFTER INSERT OR UPDATE ON "SellerPayout" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION seller_payout_proof();
COMMIT;
