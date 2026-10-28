BEGIN;
CREATE TABLE "LedgerTransaction" (
 id TEXT PRIMARY KEY,"orderId" TEXT NOT NULL REFERENCES "ProtectedOrder"("orderId") ON DELETE RESTRICT,
 "sourceKey" TEXT NOT NULL UNIQUE CHECK(length("sourceKey") BETWEEN 8 AND 160),"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 kind TEXT NOT NULL CHECK(kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE','HOLD_PLACED','HOLD_RELEASED','AVAILABLE_RELEASED','PAYOUT_RESERVED','PAYOUT_SUCCEEDED','PAYOUT_FAILED','REFUND_RESERVED','REFUND_SUCCEEDED','REFUND_FAILED','RECOVERY_RECOGNIZED','RECOVERY_FUNDED')),
 currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),"paymentEventId" TEXT UNIQUE REFERENCES "PhysicalPaymentEvent"(id) ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),"createdXid" BIGINT NOT NULL DEFAULT txid_current(),UNIQUE(id,"orderId"),
 CHECK((kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE'))=("paymentEventId" IS NOT NULL))
);
CREATE UNIQUE INDEX "LedgerTransaction_one_payment_idx" ON "LedgerTransaction"("orderId") WHERE kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE');
CREATE INDEX "LedgerTransaction_orderId_createdAt_idx" ON "LedgerTransaction"("orderId","createdAt");
CREATE TABLE "LedgerEntry" (
 id TEXT PRIMARY KEY,"transactionId" TEXT NOT NULL,"orderId" TEXT NOT NULL,"allocationId" TEXT,
 ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 0 AND 499),
 account TEXT NOT NULL CHECK(account IN ('FUNDS','RECOVERY_RECEIVABLE','PLATFORM_SHARE','PARTNER_HELD','PARTNER_RESERVE','PARTNER_DISPUTED','PARTNER_AVAILABLE','PARTNER_INFLIGHT','REFUND_HELD')),
 direction TEXT NOT NULL CHECK(direction IN ('DEBIT','CREDIT')),"amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 FOREIGN KEY("transactionId","orderId") REFERENCES "LedgerTransaction"(id,"orderId") ON DELETE RESTRICT,
 FOREIGN KEY("allocationId","orderId") REFERENCES "SellerAllocation"(id,"orderId") ON DELETE RESTRICT,
 CHECK(account IN ('FUNDS','PLATFORM_SHARE') OR "allocationId" IS NOT NULL),UNIQUE("transactionId",ordinal)
);
CREATE INDEX "LedgerEntry_orderId_account_idx" ON "LedgerEntry"("orderId",account);
CREATE INDEX "LedgerEntry_allocationId_account_idx" ON "LedgerEntry"("allocationId",account);
CREATE TRIGGER ledger_transaction_immutable BEFORE UPDATE OR DELETE ON "LedgerTransaction" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER ledger_entry_immutable BEFORE UPDATE OR DELETE ON "LedgerEntry" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION ledger_entry_sealed() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE created BIGINT;
BEGIN
 SELECT "createdXid" INTO created FROM "LedgerTransaction" WHERE id=NEW."transactionId";
 IF created IS DISTINCT FROM txid_current() THEN RAISE EXCEPTION 'LEDGER_SEALED'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER ledger_entry_sealed BEFORE INSERT ON "LedgerEntry" FOR EACH ROW EXECUTE FUNCTION ledger_entry_sealed();
CREATE FUNCTION ledger_conservation_check() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE journal "LedgerTransaction"%ROWTYPE; parent "PhysicalOrder"%ROWTYPE; target TEXT; debit NUMERIC; credit NUMERIC; funds NUMERIC;
BEGIN
 IF TG_TABLE_NAME='LedgerTransaction' THEN target:=NEW.id; ELSE target:=NEW."transactionId"; END IF;
 SELECT * INTO journal FROM "LedgerTransaction" WHERE id=target;
 SELECT * INTO parent FROM "PhysicalOrder" WHERE id=journal."orderId";
 -- Serialize all obligation changes on the same immutable parent receipt.
 PERFORM 1 FROM "PhysicalOrder" WHERE id=parent.id FOR UPDATE;
 SELECT COALESCE(sum("amountMinor") FILTER(WHERE direction='DEBIT'),0),COALESCE(sum("amountMinor") FILTER(WHERE direction='CREDIT'),0) INTO debit,credit FROM "LedgerEntry" WHERE "transactionId"=target;
 IF debit<>credit OR debit<=0 OR debit>9223372036854775807 OR (SELECT count(*) FROM "LedgerEntry" WHERE "transactionId"=target)<2
 OR EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=target AND currency<>journal.currency) OR journal.currency<>parent.currency THEN RAISE EXCEPTION 'UNBALANCED_JOURNAL'; END IF;
 IF EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "orderId"=parent.id AND account IN ('PARTNER_HELD','PARTNER_RESERVE','PARTNER_DISPUTED','PARTNER_AVAILABLE','PARTNER_INFLIGHT','REFUND_HELD','PLATFORM_SHARE') GROUP BY "allocationId",account HAVING sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END)<0) THEN RAISE EXCEPTION 'INSUFFICIENT_OBLIGATION'; END IF;
 IF EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "orderId"=parent.id AND account='RECOVERY_RECEIVABLE' GROUP BY "allocationId" HAVING sum(CASE direction WHEN 'DEBIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END)<0) THEN RAISE EXCEPTION 'INSUFFICIENT_RECEIVABLE'; END IF;
 SELECT COALESCE(sum(CASE direction WHEN 'DEBIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END),0) INTO funds FROM "LedgerEntry" WHERE "orderId"=parent.id AND account='FUNDS';
 IF funds<0 OR funds>parent."amountMinor" THEN RAISE EXCEPTION 'INSUFFICIENT_FUNDS'; END IF;
 IF journal.kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE') THEN
  IF NOT EXISTS(SELECT 1 FROM "PhysicalPaymentEvent" WHERE id=journal."paymentEventId" AND "orderId"=parent.id AND outcome='success')
  OR parent."paymentStatus" NOT IN ('PAID','REFUND_REQUIRED') OR debit<>parent."amountMinor"
  OR (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=target AND account='FUNDS' AND direction='DEBIT' AND "allocationId" IS NULL)<>parent."amountMinor"
  OR EXISTS(SELECT 1 FROM "LedgerEntry" WHERE "transactionId"=target AND (direction='DEBIT' AND account<>'FUNDS' OR direction='CREDIT' AND account NOT IN ('PARTNER_HELD','PARTNER_RESERVE','PLATFORM_SHARE','REFUND_HELD'))) THEN RAISE EXCEPTION 'VERIFIED_PAYMENT_REQUIRED'; END IF;
  IF EXISTS(SELECT 1 FROM "SellerAllocation" a WHERE a."orderId"=parent.id AND (
   journal.kind='PAYMENT_VERIFIED' AND (
    (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=target AND "allocationId"=a.id AND direction='CREDIT' AND account='PARTNER_HELD')<>a."partnerMinor"-a."reserveMinor" OR
    (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=target AND "allocationId"=a.id AND direction='CREDIT' AND account='PARTNER_RESERVE')<>a."reserveMinor" OR
    (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=target AND "allocationId"=a.id AND direction='CREDIT' AND account='PLATFORM_SHARE')<>a."platformMinor") OR
   journal.kind='PAYMENT_LATE' AND (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=target AND "allocationId"=a.id AND direction='CREDIT' AND account='REFUND_HELD')<>a."amountMinor"
  )) THEN RAISE EXCEPTION 'PAYMENT_ALLOCATION_MISMATCH'; END IF;
 ELSE
  IF (SELECT count(DISTINCT "allocationId") FROM "LedgerEntry" WHERE "transactionId"=target)<>1 THEN RAISE EXCEPTION 'SUPPLIER_BOUNDARY_REQUIRED'; END IF;
  IF NOT EXISTS(SELECT 1 FROM "LedgerTransaction" WHERE "orderId"=parent.id AND kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE')) THEN RAISE EXCEPTION 'VERIFIED_PAYMENT_REQUIRED'; END IF;
 END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER ledger_transaction_balanced AFTER INSERT ON "LedgerTransaction" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ledger_conservation_check();
CREATE CONSTRAINT TRIGGER ledger_entry_balanced AFTER INSERT ON "LedgerEntry" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ledger_conservation_check();
COMMIT;
