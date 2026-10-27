BEGIN;
ALTER TABLE "LedgerEntry" DROP CONSTRAINT "LedgerEntry_account_check";
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_account_check" CHECK(account IN ('FUNDS','RECOVERY_RECEIVABLE','COVERAGE_PAYABLE','PLATFORM_SHARE','PARTNER_HELD','PARTNER_RESERVE','PARTNER_DISPUTED','PARTNER_AVAILABLE','PARTNER_INFLIGHT','REFUND_HELD'));
CREATE TABLE "ProtectedRecoveryReceipt" (
 id TEXT PRIMARY KEY,"caseId" TEXT NOT NULL REFERENCES "ProtectedCase"(id) ON DELETE RESTRICT,
 "allocationId" TEXT NOT NULL REFERENCES "SellerAllocation"(id) ON DELETE RESTRICT,
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),currency CHAR(3) NOT NULL,
 provider TEXT NOT NULL,"eventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL,
 source TEXT NOT NULL,payload JSONB NOT NULL,"actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 "fundingJournalId" TEXT NOT NULL UNIQUE REFERENCES "LedgerTransaction"(id) ON DELETE RESTRICT,
 "debtJournalId" TEXT NOT NULL UNIQUE REFERENCES "LedgerTransaction"(id) ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE(provider,"eventId")
);
CREATE INDEX "ProtectedRecoveryReceipt_caseId_allocationId_idx" ON "ProtectedRecoveryReceipt"("caseId","allocationId");
CREATE TRIGGER protected_recovery_immutable BEFORE UPDATE OR DELETE ON "ProtectedRecoveryReceipt" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION protected_recovery_proof() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target TEXT; amount BIGINT; held NUMERIC; covered NUMERIC; obligation NUMERIC; order_id TEXT; journal "LedgerTransaction"%ROWTYPE;
BEGIN
 SELECT c."orderId" INTO order_id FROM "ProtectedCase" c WHERE c.id=NEW."caseId";
 PERFORM 1 FROM "PhysicalOrder" WHERE id=order_id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM "SellerAllocation" a WHERE a.id=NEW."allocationId" AND a."orderId"=order_id AND a.currency=NEW.currency) THEN RAISE EXCEPTION 'RECOVERY_ALLOCATION_MISMATCH'; END IF;
 SELECT COALESCE(sum("partnerMinor"::numeric),0) INTO obligation FROM "ProtectedCaseUnit" WHERE "caseId"=NEW."caseId" AND "allocationId"=NEW."allocationId";
 SELECT COALESCE(sum("amountMinor"::numeric),0) INTO held FROM "ProtectedCaseHold" WHERE "caseId"=NEW."caseId" AND "allocationId"=NEW."allocationId";
 SELECT COALESCE(sum("amountMinor"::numeric),0) INTO covered FROM "ProtectedRecoveryReceipt" WHERE "caseId"=NEW."caseId" AND "allocationId"=NEW."allocationId";
 IF covered+held>obligation THEN RAISE EXCEPTION 'RECOVERY_EXCEEDS_OBLIGATION'; END IF;
 FOR target IN SELECT unnest(ARRAY[NEW."fundingJournalId",NEW."debtJournalId"]) LOOP
  SELECT * INTO journal FROM "LedgerTransaction" WHERE id=target;
  IF journal."createdXid"<>txid_current() OR journal."orderId"<>order_id OR journal.currency<>NEW.currency THEN RAISE EXCEPTION 'RECOVERY_PROOF_MISMATCH'; END IF;
  IF target=NEW."fundingJournalId" THEN
   IF journal.kind<>'RECOVERY_FUNDED' OR NOT EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=target AND account='FUNDS' AND direction='DEBIT' AND "amountMinor"=NEW."amountMinor" AND "allocationId"=NEW."allocationId") OR NOT EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=target AND account='COVERAGE_PAYABLE' AND direction='CREDIT' AND "amountMinor"=NEW."amountMinor" AND "allocationId"=NEW."allocationId") THEN RAISE EXCEPTION 'RECOVERY_PROOF_MISMATCH'; END IF;
  ELSE
   IF journal.kind<>'RECOVERY_RECOGNIZED' OR NOT EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=target AND account='RECOVERY_RECEIVABLE' AND direction='DEBIT' AND "amountMinor"=NEW."amountMinor" AND "allocationId"=NEW."allocationId") OR NOT EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=target AND account='PARTNER_DISPUTED' AND direction='CREDIT' AND "amountMinor"=NEW."amountMinor" AND "allocationId"=NEW."allocationId") THEN RAISE EXCEPTION 'RECOVERY_PROOF_MISMATCH'; END IF;
  END IF;
 END LOOP;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER protected_recovery_proof AFTER INSERT ON "ProtectedRecoveryReceipt" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_recovery_proof();
COMMIT;
