BEGIN;
CREATE TABLE "SettlementRiskConsumptionProof" (
 id TEXT PRIMARY KEY,"reservationId" TEXT NOT NULL REFERENCES "SettlementRiskReservation"(id) ON DELETE RESTRICT,
 "recoveryReceiptId" TEXT NOT NULL REFERENCES "ProtectedRecoveryReceipt"(id) ON DELETE RESTRICT,
 provider TEXT NOT NULL,"eventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),currency CHAR(3) NOT NULL,UNIQUE(provider,"eventId")
);
CREATE TABLE "SettlementRiskAdjustment" (
 id TEXT PRIMARY KEY,"reservationId" TEXT NOT NULL REFERENCES "SettlementRiskReservation"(id) ON DELETE RESTRICT,
 kind TEXT NOT NULL CHECK(kind IN ('RELEASED','CONSUMED')),"amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,evidence TEXT NOT NULL CHECK(length(evidence) BETWEEN 1 AND 1000),
 "consumptionId" TEXT UNIQUE REFERENCES "SettlementRiskConsumptionProof"(id) ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),CHECK((kind='CONSUMED')=("consumptionId" IS NOT NULL))
);
CREATE INDEX "SettlementRiskAdjustment_reservationId_idx" ON "SettlementRiskAdjustment"("reservationId");
CREATE VIEW "SettlementRiskOutstanding" AS SELECT r.*,
 (r."amountMinor"-COALESCE((SELECT sum(x."amountMinor") FROM "SettlementRiskAdjustment" x WHERE x."reservationId"=r.id AND x.kind='RELEASED'),0))::bigint AS "committedMinor",
 (r."amountMinor"-COALESCE((SELECT sum(x."amountMinor") FROM "SettlementRiskAdjustment" x WHERE x."reservationId"=r.id),0))::bigint AS "reusableMinor"
 FROM "SettlementRiskReservation" r;
CREATE FUNCTION settlement_risk_adjustment_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r "SettlementRiskReservation"%ROWTYPE; p "SettlementRiskConsumptionProof"%ROWTYPE; receipt "ProtectedRecoveryReceipt"%ROWTYPE;
BEGIN
 SELECT * INTO r FROM "SettlementRiskReservation" WHERE id=NEW."reservationId";
 PERFORM 1 FROM "SettlementControl" WHERE "partnerId"=r."partnerId" FOR UPDATE;
 IF NEW."amountMinor"+(SELECT COALESCE(sum("amountMinor"),0) FROM "SettlementRiskAdjustment" WHERE "reservationId"=r.id)>r."amountMinor" THEN RAISE EXCEPTION 'RISK_ADJUSTMENT_EXCEEDED'; END IF;
 IF NEW.kind='CONSUMED' THEN
  SELECT * INTO p FROM "SettlementRiskConsumptionProof" WHERE id=NEW."consumptionId";
  SELECT * INTO receipt FROM "ProtectedRecoveryReceipt" WHERE id=p."recoveryReceiptId" FOR UPDATE;
  IF p."reservationId"<>r.id OR p."amountMinor"<>NEW."amountMinor" OR receipt."allocationId"<>r."allocationId" OR receipt.currency<>r.currency OR p.currency<>r.currency
   OR (SELECT COALESCE(sum("amountMinor"),0) FROM "SettlementRiskConsumptionProof" WHERE "recoveryReceiptId"=receipt.id)>receipt."amountMinor" THEN RAISE EXCEPTION 'RISK_CONSUMPTION_MISMATCH'; END IF;
 END IF;RETURN NEW;
END $$;
CREATE TRIGGER settlement_risk_adjustment_source BEFORE INSERT ON "SettlementRiskAdjustment" FOR EACH ROW EXECUTE FUNCTION settlement_risk_adjustment_source();
CREATE TRIGGER settlement_risk_adjustment_immutable BEFORE UPDATE OR DELETE ON "SettlementRiskAdjustment" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER settlement_risk_consumption_immutable BEFORE UPDATE OR DELETE ON "SettlementRiskConsumptionProof" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION settlement_risk_consumption_sealed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "SettlementRiskAdjustment" WHERE "consumptionId"=NEW.id AND kind='CONSUMED' AND "amountMinor"=NEW."amountMinor" AND "reservationId"=NEW."reservationId") THEN RAISE EXCEPTION 'RISK_CONSUMPTION_WITHOUT_ADJUSTMENT'; END IF;RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER settlement_risk_consumption_sealed AFTER INSERT ON "SettlementRiskConsumptionProof" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION settlement_risk_consumption_sealed();
CREATE OR REPLACE FUNCTION settlement_risk_capacity() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE q "SettlementQualificationRevision"%ROWTYPE; c "SettlementCoverageReceipt"%ROWTYPE; a "SellerAllocation"%ROWTYPE; j "LedgerTransaction"%ROWTYPE; used NUMERIC; adjusted NUMERIC; consumed NUMERIC;
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'risk reservation is immutable'; END IF;
 IF TG_OP='UPDATE' AND (to_jsonb(NEW)-ARRAY['state','version']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','version']) THEN RAISE EXCEPTION 'risk reservation is immutable'; END IF;
 PERFORM 1 FROM "SettlementControl" WHERE "partnerId"=NEW."partnerId" FOR UPDATE;
 SELECT * INTO q FROM "SettlementQualificationRevision" WHERE id=NEW."qualificationId";
 SELECT * INTO c FROM "SettlementCoverageReceipt" WHERE id=NEW."coverageId";
 SELECT * INTO a FROM "SellerAllocation" WHERE id=NEW."allocationId";
 SELECT * INTO j FROM "LedgerTransaction" WHERE id=NEW."journalId";
 IF NEW.currency<>q.currency OR NEW.currency<>c.currency OR NEW.currency<>a.currency OR q.scope<>c.scope OR q."policyRevisionId"<>c."policyRevisionId" OR j."orderId"<>a."orderId" OR j.kind<>'AVAILABLE_RELEASED' THEN RAISE EXCEPTION 'RISK_BINDING_MISMATCH'; END IF;
 IF TG_OP='INSERT' AND (j."createdXid"<>txid_current() OR (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=j.id AND "allocationId"=a.id AND account='PARTNER_AVAILABLE' AND direction='CREDIT')<>NEW."amountMinor") THEN RAISE EXCEPTION 'RISK_ATOMIC_RESERVATION_REQUIRED'; END IF;
 SELECT COALESCE(sum("amountMinor"),0),COALESCE(sum("amountMinor") FILTER(WHERE kind='CONSUMED'),0) INTO adjusted,consumed FROM "SettlementRiskAdjustment" WHERE "reservationId"=NEW.id;
 IF TG_OP='UPDATE' AND ((OLD.state<>'ACTIVE' AND NEW.state<>OLD.state) OR (NEW.state='RELEASED' AND (adjusted<>NEW."amountMinor" OR consumed<>0)) OR (NEW.state='CONSUMED' AND (adjusted<>NEW."amountMinor" OR consumed=0))) THEN RAISE EXCEPTION 'RISK_TRANSITION_WITHOUT_EVIDENCE'; END IF;
 SELECT COALESCE(sum("amountMinor") FILTER(WHERE kind='RELEASED'),0) INTO used FROM "SettlementRiskAdjustment" WHERE "reservationId"=NEW.id;
 IF NEW.state IN ('ACTIVE','CONSUMED') AND (
 NEW."amountMinor"-used+(SELECT COALESCE(sum("committedMinor"),0) FROM "SettlementRiskOutstanding" WHERE "partnerId"=NEW."partnerId" AND currency=NEW.currency AND state IN ('ACTIVE','CONSUMED') AND id<>NEW.id)>q."limitMinor"
 OR NEW."amountMinor"-used+(SELECT COALESCE(sum("committedMinor"),0) FROM "SettlementRiskOutstanding" WHERE "coverageId"=c.id AND state IN ('ACTIVE','CONSUMED') AND id<>NEW.id)>c."amountMinor") THEN RAISE EXCEPTION 'RISK_CAPACITY_EXCEEDED'; END IF;RETURN NEW;
END $$;
COMMIT;
