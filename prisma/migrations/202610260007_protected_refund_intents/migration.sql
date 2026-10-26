BEGIN;
CREATE TABLE "ProtectedRefundIntent" (
 id TEXT PRIMARY KEY,"caseId" TEXT NOT NULL,"orderId" TEXT NOT NULL,"allocationId" TEXT NOT NULL,
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 "authorizedById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 "paymentEventId" TEXT NOT NULL REFERENCES "PhysicalPaymentEvent"(id) ON DELETE RESTRICT,
 "providerReference" TEXT NOT NULL,snapshot JSONB NOT NULL CHECK(jsonb_typeof(snapshot)='object'),
 state TEXT NOT NULL DEFAULT 'AUTHORIZED' CHECK(state IN ('AUTHORIZED','REQUESTED','PROCESSING','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 FOREIGN KEY("caseId","orderId") REFERENCES "ProtectedCase"(id,"orderId") ON DELETE RESTRICT,
 FOREIGN KEY("allocationId","orderId") REFERENCES "SellerAllocation"(id,"orderId") ON DELETE RESTRICT,UNIQUE("caseId","allocationId")
);
CREATE INDEX "ProtectedRefundIntent_orderId_state_idx" ON "ProtectedRefundIntent"("orderId",state);
CREATE INDEX "ProtectedRefundIntent_authorizedById_idx" ON "ProtectedRefundIntent"("authorizedById");
CREATE INDEX "ProtectedRefundIntent_paymentEventId_idx" ON "ProtectedRefundIntent"("paymentEventId");
CREATE TRIGGER protected_refund_intent_snapshot BEFORE UPDATE OR DELETE ON "ProtectedRefundIntent" FOR EACH ROW EXECUTE FUNCTION protected_mutable_state_only();
CREATE FUNCTION protected_refund_intent_bound() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE gross NUMERIC; allocated NUMERIC; held NUMERIC;
BEGIN
 PERFORM 1 FROM "PhysicalOrder" WHERE id=NEW."orderId" FOR UPDATE;
 SELECT sum("amountMinor"::numeric) INTO gross FROM "ProtectedCaseUnit" WHERE "caseId"=NEW."caseId" AND "allocationId"=NEW."allocationId";
 IF gross IS NULL OR NEW."amountMinor"<>gross OR NOT EXISTS(SELECT 1 FROM "ProtectedCase" WHERE id=NEW."caseId" AND state IN ('REFUND_AUTHORIZED','REFUNDED','RECONCILIATION_REQUIRED'))
 OR NOT EXISTS(SELECT 1 FROM "PhysicalPaymentEvent" e JOIN "PhysicalOrder" o ON o.id=e."orderId" WHERE e.id=NEW."paymentEventId" AND e.outcome='success' AND o.id=NEW."orderId" AND o.currency=NEW.currency AND o."providerReference"=NEW."providerReference") THEN RAISE EXCEPTION 'REFUND_SNAPSHOT_MISMATCH'; END IF;
 SELECT COALESCE(sum("amountMinor"::numeric),0) INTO allocated FROM "ProtectedRefundIntent" WHERE "allocationId"=NEW."allocationId" AND state IN ('AUTHORIZED','REQUESTED','PROCESSING','RECONCILIATION_REQUIRED');
 SELECT COALESCE(sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END),0) INTO held FROM "LedgerEntry" WHERE "allocationId"=NEW."allocationId" AND account='REFUND_HELD';
 IF allocated>held THEN RAISE EXCEPTION 'REFUND_RESERVATION_REQUIRED'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER protected_refund_intent_bound AFTER INSERT OR UPDATE ON "ProtectedRefundIntent" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_refund_intent_bound();
COMMIT;
