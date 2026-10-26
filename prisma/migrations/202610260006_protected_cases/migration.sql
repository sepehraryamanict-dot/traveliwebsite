BEGIN;
ALTER TABLE "SellerAllocationLine" ADD CONSTRAINT "SellerAllocationLine_id_orderId_key" UNIQUE(id,"orderId");
CREATE TABLE "ProtectedCase" (
 id TEXT PRIMARY KEY,"orderId" TEXT NOT NULL,"userId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 kind TEXT NOT NULL CHECK(kind IN ('DISPUTE','RETURN')),state TEXT NOT NULL DEFAULT 'OPEN' CHECK(state IN ('OPEN','APPROVED','REJECTED','WITHDRAWN','RETURN_EXPECTED','RETURN_IN_TRANSIT','RETURN_RECEIVED','REFUND_AUTHORIZED','REFUNDED','CLOSED_NO_REFUND','NEEDS_FUNDING','RECONCILIATION_REQUIRED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 4000),
 "createdXid" BIGINT NOT NULL DEFAULT txid_current(),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 FOREIGN KEY("orderId","userId") REFERENCES "PhysicalOrder"(id,"userId") ON DELETE RESTRICT,UNIQUE(id,"orderId")
);
CREATE INDEX "ProtectedCase_orderId_createdAt_idx" ON "ProtectedCase"("orderId","createdAt");
CREATE INDEX "ProtectedCase_state_createdAt_idx" ON "ProtectedCase"(state,"createdAt");
CREATE INDEX "ProtectedCase_userId_idx" ON "ProtectedCase"("userId");
CREATE TABLE "ProtectedCaseUnit" (
 "caseId" TEXT NOT NULL,"orderId" TEXT NOT NULL,"lineId" TEXT NOT NULL,"allocationId" TEXT NOT NULL,ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 0 AND 98),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">=0),"partnerMinor" BIGINT NOT NULL CHECK("partnerMinor">=0),"platformMinor" BIGINT NOT NULL CHECK("platformMinor">=0),"reserveMinor" BIGINT NOT NULL CHECK("reserveMinor">=0),
 PRIMARY KEY("caseId","lineId",ordinal),
 FOREIGN KEY("caseId","orderId") REFERENCES "ProtectedCase"(id,"orderId") ON DELETE RESTRICT,
 FOREIGN KEY("lineId","orderId") REFERENCES "SellerAllocationLine"(id,"orderId") ON DELETE RESTRICT,
 FOREIGN KEY("lineId","allocationId") REFERENCES "SellerAllocationLine"(id,"allocationId") ON DELETE RESTRICT,
 CHECK("amountMinor"::numeric="partnerMinor"::numeric+"platformMinor"::numeric AND "reserveMinor"<="partnerMinor")
);
CREATE INDEX "ProtectedCaseUnit_lineId_idx" ON "ProtectedCaseUnit"("lineId");
CREATE INDEX "ProtectedCaseUnit_allocationId_idx" ON "ProtectedCaseUnit"("allocationId");
CREATE TABLE "ProtectedCaseHold" (
 id TEXT PRIMARY KEY,"caseId" TEXT NOT NULL REFERENCES "ProtectedCase"(id) ON DELETE RESTRICT,
 "allocationId" TEXT NOT NULL REFERENCES "SellerAllocation"(id) ON DELETE RESTRICT,
 "sourceAccount" TEXT NOT NULL CHECK("sourceAccount" IN ('PARTNER_HELD','PARTNER_AVAILABLE','PARTNER_RESERVE')),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),"journalId" TEXT NOT NULL UNIQUE REFERENCES "LedgerTransaction"(id) ON DELETE RESTRICT
);
CREATE INDEX "ProtectedCaseHold_caseId_idx" ON "ProtectedCaseHold"("caseId");
CREATE INDEX "ProtectedCaseHold_allocationId_idx" ON "ProtectedCaseHold"("allocationId");
CREATE TABLE "ProtectedCaseEvent" (
 id TEXT PRIMARY KEY,"caseId" TEXT NOT NULL REFERENCES "ProtectedCase"(id) ON DELETE RESTRICT,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 action TEXT NOT NULL,evidence TEXT NOT NULL CHECK(length(evidence)<=4000),result JSONB NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE("actorId","requestKey")
);
CREATE INDEX "ProtectedCaseEvent_caseId_createdAt_idx" ON "ProtectedCaseEvent"("caseId","createdAt");
CREATE TABLE "ProtectedReturnStock" (
 id TEXT PRIMARY KEY,"caseId" TEXT NOT NULL REFERENCES "ProtectedCase"(id) ON DELETE RESTRICT,"productId" TEXT NOT NULL REFERENCES "Product"(id) ON DELETE RESTRICT,
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 99),state TEXT NOT NULL DEFAULT 'QUARANTINED' CHECK(state IN ('QUARANTINED','RESTOCKED','DISPOSED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE("caseId","productId")
);
CREATE TRIGGER protected_case_snapshot BEFORE UPDATE OR DELETE ON "ProtectedCase" FOR EACH ROW EXECUTE FUNCTION protected_mutable_state_only();
CREATE TRIGGER protected_return_stock_snapshot BEFORE UPDATE OR DELETE ON "ProtectedReturnStock" FOR EACH ROW EXECUTE FUNCTION protected_mutable_state_only();
CREATE TRIGGER protected_case_unit_immutable BEFORE UPDATE OR DELETE ON "ProtectedCaseUnit" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER protected_case_hold_immutable BEFORE UPDATE OR DELETE ON "ProtectedCaseHold" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER protected_case_event_immutable BEFORE UPDATE OR DELETE ON "ProtectedCaseEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
-- Independent SQL computation of the stable largest-remainder unit snapshot.
CREATE FUNCTION protected_claim_unit_money(target TEXT,unit INTEGER) RETURNS TABLE(gross BIGINT,partner BIGINT,platform BIGINT,reserve BIGINT) LANGUAGE SQL STABLE AS $$
 WITH l AS (SELECT * FROM "SellerAllocationLine" WHERE id=target),
 g AS (SELECT l.*,i,"amountMinor"/quantity+CASE WHEN i<mod("amountMinor",quantity) THEN 1 ELSE 0 END AS g FROM l CROSS JOIN LATERAL generate_series(0,quantity-1) AS i),
 pb AS (SELECT *,floor("partnerMinor"::numeric*g/"amountMinor") AS pb,mod("partnerMinor"::numeric*g,"amountMinor") AS pr FROM g),
 pp AS (SELECT *,pb+CASE WHEN row_number() OVER(ORDER BY pr DESC,i)<= "partnerMinor"-sum(pb) OVER() THEN 1 ELSE 0 END AS p FROM pb),
 rb AS (SELECT *,CASE WHEN "partnerMinor"=0 THEN 0 ELSE floor("reserveMinor"::numeric*p/"partnerMinor") END AS rb,CASE WHEN "partnerMinor"=0 THEN 0 ELSE mod("reserveMinor"::numeric*p,"partnerMinor") END AS rr FROM pp),
 r AS (SELECT *,rb+CASE WHEN row_number() OVER(ORDER BY rr DESC,i)<= "reserveMinor"-sum(rb) OVER() THEN 1 ELSE 0 END AS r FROM rb)
 SELECT g::bigint,p::bigint,(g-p)::bigint,r::bigint FROM r WHERE i=unit;
$$;
CREATE FUNCTION protected_claim_unit_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent "ProtectedCase"%ROWTYPE; source "SellerAllocationLine"%ROWTYPE; expected RECORD;
BEGIN
 SELECT * INTO parent FROM "ProtectedCase" WHERE id=NEW."caseId";
 SELECT * INTO source FROM "SellerAllocationLine" WHERE id=NEW."lineId" FOR UPDATE;
 IF parent."createdXid"<>txid_current() OR parent.state<>'OPEN' THEN RAISE EXCEPTION 'CASE_SEALED'; END IF;
 IF NEW.ordinal>=source.quantity OR EXISTS(SELECT 1 FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=source.id AND u.ordinal=NEW.ordinal AND c.state NOT IN ('REJECTED','WITHDRAWN')) THEN RAISE EXCEPTION 'CLAIM_QUANTITY_EXCEEDED'; END IF;
 SELECT * INTO expected FROM protected_claim_unit_money(source.id,NEW.ordinal);
 IF NEW."amountMinor"<>expected.gross OR NEW."partnerMinor"<>expected.partner OR NEW."platformMinor"<>expected.platform OR NEW."reserveMinor"<>expected.reserve THEN RAISE EXCEPTION 'CLAIM_MONEY_MISMATCH'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_claim_unit_guard BEFORE INSERT ON "ProtectedCaseUnit" FOR EACH ROW EXECUTE FUNCTION protected_claim_unit_guard();
COMMIT;
