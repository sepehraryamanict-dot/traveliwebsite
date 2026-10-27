BEGIN;
CREATE FUNCTION protected_return_stock_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE expected INTEGER; parent "ProtectedCase"%ROWTYPE;
BEGIN
 SELECT * INTO parent FROM "ProtectedCase" WHERE id=NEW."caseId";
 SELECT count(*)::int INTO expected FROM "ProtectedCaseUnit" u JOIN "SellerAllocationLine" l ON l.id=u."lineId" WHERE u."caseId"=NEW."caseId" AND l."productId"=NEW."productId";
 IF TG_OP='INSERT' THEN
  IF parent.kind<>'RETURN' OR parent.state NOT IN ('RETURN_EXPECTED','RETURN_IN_TRANSIT','RETURN_RECEIVED') OR expected<>NEW.quantity OR NEW.state<>'QUARANTINED' THEN RAISE EXCEPTION 'RETURN_STOCK_SOURCE_REQUIRED'; END IF;
 ELSE
  IF OLD.state<>'QUARANTINED' OR NEW.state NOT IN ('RESTOCKED','DISPOSED') OR NEW.version<>OLD.version+1 THEN RAISE EXCEPTION 'RETURN_STOCK_TERMINAL'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_return_stock_source BEFORE INSERT OR UPDATE ON "ProtectedReturnStock" FOR EACH ROW EXECUTE FUNCTION protected_return_stock_source();
CREATE FUNCTION protected_case_hold_proof() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE source "LedgerTransaction"%ROWTYPE; parent "ProtectedCase"%ROWTYPE; maximum NUMERIC; held NUMERIC;
BEGIN
 SELECT * INTO source FROM "LedgerTransaction" WHERE id=NEW."journalId";
 SELECT * INTO parent FROM "ProtectedCase" WHERE id=NEW."caseId";
 SELECT COALESCE(sum("partnerMinor"::numeric),0) INTO maximum FROM "ProtectedCaseUnit" WHERE "caseId"=NEW."caseId" AND "allocationId"=NEW."allocationId";
 SELECT COALESCE(sum("amountMinor"::numeric),0) INTO held FROM "ProtectedCaseHold" WHERE "caseId"=NEW."caseId" AND "allocationId"=NEW."allocationId";
 IF source.kind<>'HOLD_PLACED' OR source."createdXid"<>txid_current() OR source."orderId"<>parent."orderId" OR held>maximum
 OR (SELECT count(*) FROM "LedgerEntry" WHERE "transactionId"=source.id)<>2
 OR NOT EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=source.id AND "allocationId"=NEW."allocationId" AND account=NEW."sourceAccount" AND direction='DEBIT' AND "amountMinor"=NEW."amountMinor")
 OR NOT EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=source.id AND "allocationId"=NEW."allocationId" AND account='PARTNER_DISPUTED' AND direction='CREDIT' AND "amountMinor"=NEW."amountMinor") THEN RAISE EXCEPTION 'CASE_HOLD_PROOF_REQUIRED'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER protected_case_hold_proof AFTER INSERT ON "ProtectedCaseHold" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_case_hold_proof();
COMMIT;
