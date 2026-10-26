BEGIN;
ALTER TABLE "SellerAllocation" ADD CONSTRAINT "SellerAllocation_id_partnerId_key" UNIQUE(id,"partnerId");
CREATE TABLE "SettlementDestinationRevision" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,
 scope TEXT NOT NULL CHECK(scope IN ('TEST_ONLY','REAL')),currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 "providerRef" TEXT NOT NULL CHECK(length("providerRef") BETWEEN 8 AND 160),"maskedLabel" TEXT NOT NULL CHECK(length("maskedLabel") BETWEEN 1 AND 120),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE(id,"partnerId")
);
CREATE TABLE "SettlementQualificationRevision" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,
 "policyRevisionId" TEXT NOT NULL REFERENCES "ProtectionPolicyRevision"(id) ON DELETE RESTRICT,
 scope TEXT NOT NULL CHECK(scope IN ('TEST_ONLY','REAL')),currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 "limitMinor" BIGINT NOT NULL CHECK("limitMinor">0),"expiresAt" TIMESTAMP(3) NOT NULL,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 1000),
 version INTEGER NOT NULL CHECK(version>0),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE(id,"partnerId")
);
CREATE TABLE "SettlementCoverageReceipt" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,
 "policyRevisionId" TEXT NOT NULL REFERENCES "ProtectionPolicyRevision"(id) ON DELETE RESTRICT,
 scope TEXT NOT NULL CHECK(scope IN ('TEST_ONLY','REAL')),currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),"expiresAt" TIMESTAMP(3) NOT NULL,
 provider TEXT NOT NULL,"providerEventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),source TEXT NOT NULL,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE(id,"partnerId"),UNIQUE(provider,"providerEventId")
);
CREATE TABLE "SettlementControl" (
 "partnerId" TEXT PRIMARY KEY REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,version INTEGER NOT NULL DEFAULT 0 CHECK(version>=0),
 "destinationId" TEXT,"qualificationId" TEXT,"coverageId" TEXT,
 FOREIGN KEY("destinationId","partnerId") REFERENCES "SettlementDestinationRevision"(id,"partnerId") ON DELETE RESTRICT,
 FOREIGN KEY("qualificationId","partnerId") REFERENCES "SettlementQualificationRevision"(id,"partnerId") ON DELETE RESTRICT,
 FOREIGN KEY("coverageId","partnerId") REFERENCES "SettlementCoverageReceipt"(id,"partnerId") ON DELETE RESTRICT
);
CREATE TABLE "SettlementAuthorityEvent" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,"actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 "requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 action TEXT NOT NULL,result JSONB NOT NULL CHECK(jsonb_typeof(result)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE("actorId","requestKey")
);
CREATE INDEX "SettlementAuthorityEvent_partnerId_createdAt_idx" ON "SettlementAuthorityEvent"("partnerId","createdAt");
CREATE TABLE "SettlementRiskReservation" (
 id TEXT PRIMARY KEY,"partnerId" TEXT NOT NULL,"allocationId" TEXT NOT NULL,"qualificationId" TEXT NOT NULL,"coverageId" TEXT NOT NULL,
 "journalId" TEXT NOT NULL UNIQUE REFERENCES "LedgerTransaction"(id) ON DELETE RESTRICT,
 currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),"amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),
 state TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(state IN ('ACTIVE','RELEASED','CONSUMED')),version INTEGER NOT NULL DEFAULT 1,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 FOREIGN KEY("allocationId","partnerId") REFERENCES "SellerAllocation"(id,"partnerId") ON DELETE RESTRICT,
 FOREIGN KEY("qualificationId","partnerId") REFERENCES "SettlementQualificationRevision"(id,"partnerId") ON DELETE RESTRICT,
 FOREIGN KEY("coverageId","partnerId") REFERENCES "SettlementCoverageReceipt"(id,"partnerId") ON DELETE RESTRICT
);
CREATE INDEX "SettlementRiskReservation_partnerId_currency_state_idx" ON "SettlementRiskReservation"("partnerId",currency,state);
CREATE INDEX "SettlementRiskReservation_coverageId_state_idx" ON "SettlementRiskReservation"("coverageId",state);
CREATE INDEX "SettlementRiskReservation_allocationId_idx" ON "SettlementRiskReservation"("allocationId");
CREATE TRIGGER settlement_destination_immutable BEFORE UPDATE OR DELETE ON "SettlementDestinationRevision" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER settlement_qualification_immutable BEFORE UPDATE OR DELETE ON "SettlementQualificationRevision" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER settlement_coverage_immutable BEFORE UPDATE OR DELETE ON "SettlementCoverageReceipt" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER settlement_authority_event_immutable BEFORE UPDATE OR DELETE ON "SettlementAuthorityEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION settlement_risk_capacity() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE q "SettlementQualificationRevision"%ROWTYPE; c "SettlementCoverageReceipt"%ROWTYPE; a "SellerAllocation"%ROWTYPE; j "LedgerTransaction"%ROWTYPE;
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'risk reservation is immutable'; END IF;
 IF TG_OP='UPDATE' AND (to_jsonb(NEW)-ARRAY['state','version']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','version']) THEN RAISE EXCEPTION 'risk reservation is immutable'; END IF;
 PERFORM 1 FROM "SettlementControl" WHERE "partnerId"=NEW."partnerId" FOR UPDATE;
 SELECT * INTO q FROM "SettlementQualificationRevision" WHERE id=NEW."qualificationId";
 SELECT * INTO c FROM "SettlementCoverageReceipt" WHERE id=NEW."coverageId";
 SELECT * INTO a FROM "SellerAllocation" WHERE id=NEW."allocationId";
 SELECT * INTO j FROM "LedgerTransaction" WHERE id=NEW."journalId";
 IF NEW.currency<>q.currency OR NEW.currency<>c.currency OR NEW.currency<>a.currency OR q.scope<>c.scope OR q."policyRevisionId"<>c."policyRevisionId"
 OR j."orderId"<>a."orderId" OR j.kind<>'AVAILABLE_RELEASED' THEN RAISE EXCEPTION 'RISK_BINDING_MISMATCH'; END IF;
 IF TG_OP='INSERT' AND (j."createdXid"<>txid_current() OR
 (SELECT COALESCE(sum("amountMinor"),0) FROM "LedgerEntry" WHERE "transactionId"=j.id AND "allocationId"=a.id AND account='PARTNER_AVAILABLE' AND direction='CREDIT')<>NEW."amountMinor") THEN RAISE EXCEPTION 'RISK_ATOMIC_RESERVATION_REQUIRED'; END IF;
 IF NEW.state IN ('ACTIVE','CONSUMED') AND (
 NEW."amountMinor"+(SELECT COALESCE(sum("amountMinor"::numeric),0) FROM "SettlementRiskReservation" WHERE "partnerId"=NEW."partnerId" AND currency=NEW.currency AND state IN ('ACTIVE','CONSUMED') AND id<>NEW.id)>q."limitMinor"
 OR NEW."amountMinor"+(SELECT COALESCE(sum("amountMinor"::numeric),0) FROM "SettlementRiskReservation" WHERE "coverageId"=c.id AND state IN ('ACTIVE','CONSUMED') AND id<>NEW.id)>c."amountMinor") THEN RAISE EXCEPTION 'RISK_CAPACITY_EXCEEDED'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER settlement_risk_capacity BEFORE INSERT OR UPDATE OR DELETE ON "SettlementRiskReservation" FOR EACH ROW EXECUTE FUNCTION settlement_risk_capacity();
COMMIT;
