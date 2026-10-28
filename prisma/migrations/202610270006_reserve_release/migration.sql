BEGIN;
ALTER TABLE "LedgerTransaction" DROP CONSTRAINT "LedgerTransaction_kind_check";
ALTER TABLE "LedgerTransaction" ADD CONSTRAINT "LedgerTransaction_kind_check" CHECK(kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE','HOLD_PLACED','HOLD_RELEASED','AVAILABLE_RELEASED','RESERVE_RELEASED','PAYOUT_RESERVED','PAYOUT_SUCCEEDED','PAYOUT_FAILED','REFUND_RESERVED','REFUND_SUCCEEDED','REFUND_FAILED','RECOVERY_RECOGNIZED','RECOVERY_FUNDED'));
CREATE TABLE "SettlementReserveReleaseUnit" (
 "journalId" TEXT NOT NULL REFERENCES "LedgerTransaction"(id) ON DELETE RESTRICT,
 "lineId" TEXT NOT NULL REFERENCES "SellerAllocationLine"(id) ON DELETE RESTRICT,ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 0 AND 98),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),PRIMARY KEY("journalId","lineId",ordinal)
);
CREATE INDEX "SettlementReserveReleaseUnit_lineId_ordinal_idx" ON "SettlementReserveReleaseUnit"("lineId",ordinal);
CREATE FUNCTION settlement_reserve_release_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l "SellerAllocationLine"%ROWTYPE; j "LedgerTransaction"%ROWTYPE; expected RECORD; used NUMERIC;
BEGIN
 SELECT * INTO l FROM "SellerAllocationLine" WHERE id=NEW."lineId" FOR UPDATE;
 SELECT * INTO j FROM "LedgerTransaction" WHERE id=NEW."journalId";
 SELECT * INTO expected FROM protected_claim_unit_money(NEW."lineId",NEW.ordinal);
 SELECT COALESCE(sum("amountMinor"::numeric),0) INTO used FROM "SettlementReserveReleaseUnit" WHERE "lineId"=NEW."lineId" AND ordinal=NEW.ordinal;
 IF j.kind<>'RESERVE_RELEASED' OR j."createdXid"<>txid_current() OR j."orderId"<>l."orderId" OR NEW.ordinal>=l.quantity OR used+NEW."amountMinor">expected.reserve THEN RAISE EXCEPTION 'INVALID_RESERVE_RELEASE'; END IF;RETURN NEW;
END $$;
CREATE TRIGGER settlement_reserve_release_source BEFORE INSERT ON "SettlementReserveReleaseUnit" FOR EACH ROW EXECUTE FUNCTION settlement_reserve_release_source();
CREATE TRIGGER settlement_reserve_release_immutable BEFORE UPDATE OR DELETE ON "SettlementReserveReleaseUnit" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION settlement_reserve_release_totals() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target TEXT; kind TEXT; released NUMERIC; debit NUMERIC; credit NUMERIC;
BEGIN
 IF TG_TABLE_NAME='LedgerTransaction' THEN target:=NEW.id; ELSE target:=NEW."journalId"; END IF;
 SELECT t.kind INTO kind FROM "LedgerTransaction" t WHERE t.id=target;
 IF kind<>'RESERVE_RELEASED' THEN RETURN NULL; END IF;
 SELECT COALESCE(sum("amountMinor"::numeric),0) INTO released FROM "SettlementReserveReleaseUnit" WHERE "journalId"=target;
 SELECT COALESCE(sum("amountMinor"::numeric) FILTER(WHERE account='PARTNER_RESERVE' AND direction='DEBIT'),0),COALESCE(sum("amountMinor"::numeric) FILTER(WHERE account='PARTNER_AVAILABLE' AND direction='CREDIT'),0) INTO debit,credit FROM "LedgerEntry" WHERE "transactionId"=target;
 IF released<=0 OR released<>debit OR released<>credit OR EXISTS(SELECT 1 FROM "SettlementReserveReleaseUnit" u JOIN "SellerAllocationLine" l ON l.id=u."lineId" WHERE u."journalId"=target AND NOT EXISTS(SELECT 1 FROM "LedgerEntry" e WHERE e."transactionId"=target AND e."allocationId"=l."allocationId" AND e.account='PARTNER_RESERVE' AND e.direction='DEBIT')) THEN RAISE EXCEPTION 'UNBALANCED_RESERVE_RELEASE'; END IF;RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER settlement_reserve_release_totals AFTER INSERT ON "SettlementReserveReleaseUnit" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION settlement_reserve_release_totals();
CREATE CONSTRAINT TRIGGER settlement_reserve_journal_totals AFTER INSERT ON "LedgerTransaction" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION settlement_reserve_release_totals();
COMMIT;
