BEGIN;
ALTER TABLE "Fulfillment" DROP CONSTRAINT "Fulfillment_state_check";
ALTER TABLE "Fulfillment" ADD CONSTRAINT "Fulfillment_state_check" CHECK(state IN ('TRACKING_SUBMITTED','CARRIER_ACCEPTED','IN_TRANSIT','DELIVERED','CANCELED'));
CREATE TABLE "FulfillmentUnit" (
 "fulfillmentId" TEXT NOT NULL,"lineId" TEXT NOT NULL,ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 0 AND 98),
 PRIMARY KEY("fulfillmentId","lineId",ordinal),
 FOREIGN KEY("fulfillmentId","lineId") REFERENCES "FulfillmentLine"("fulfillmentId","lineId") ON DELETE RESTRICT
);
CREATE INDEX "FulfillmentUnit_lineId_ordinal_idx" ON "FulfillmentUnit"("lineId",ordinal);
CREATE TABLE "ProtectedUnitCancellation" (
 "lineId" TEXT NOT NULL,ordinal INTEGER NOT NULL,"caseId" TEXT NOT NULL,
 "createdXid" BIGINT NOT NULL DEFAULT txid_current(),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),
 PRIMARY KEY("lineId",ordinal),
 FOREIGN KEY("caseId","lineId",ordinal) REFERENCES "ProtectedCaseUnit"("caseId","lineId",ordinal) ON DELETE RESTRICT
);
CREATE INDEX "ProtectedUnitCancellation_caseId_idx" ON "ProtectedUnitCancellation"("caseId");
-- Assign stable ordinals to existing actual shipment quantities, not delivery proof.
INSERT INTO "FulfillmentUnit" ("fulfillmentId","lineId",ordinal)
SELECT x."fulfillmentId",x."lineId",(x."priorQuantity"+n)::int FROM
 (SELECT fl.*,COALESCE(sum(fl.quantity) OVER(PARTITION BY fl."lineId" ORDER BY f."createdAt",f.id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS "priorQuantity" FROM "FulfillmentLine" fl JOIN "Fulfillment" f ON f.id=fl."fulfillmentId") x
CROSS JOIN LATERAL generate_series(0,x.quantity-1) n;
CREATE FUNCTION protected_cancel_unit_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c "ProtectedCase"%ROWTYPE; ceiling INTEGER;
BEGIN
 SELECT * INTO c FROM "ProtectedCase" WHERE id=NEW."caseId";
 SELECT quantity INTO ceiling FROM "SellerAllocationLine" WHERE id=NEW."lineId" FOR UPDATE;
 IF c.kind<>'DISPUTE' OR c.state NOT IN ('APPROVED','NEEDS_FUNDING','REFUND_AUTHORIZED') OR NEW.ordinal>=ceiling
 OR EXISTS(SELECT 1 FROM "FulfillmentUnit" u JOIN "Fulfillment" f ON f.id=u."fulfillmentId" WHERE u."lineId"=NEW."lineId" AND u.ordinal=NEW.ordinal AND f.state NOT IN ('TRACKING_SUBMITTED','CANCELED'))
 THEN RAISE EXCEPTION 'INVALID_UNIT_CANCELLATION'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_cancel_unit_source BEFORE INSERT ON "ProtectedUnitCancellation" FOR EACH ROW EXECUTE FUNCTION protected_cancel_unit_source();
CREATE TRIGGER protected_cancel_unit_immutable BEFORE UPDATE OR DELETE ON "ProtectedUnitCancellation" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE OR REPLACE FUNCTION protected_shipment_ceiling() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ceiling INTEGER; used INTEGER; canceled INTEGER;
BEGIN
 SELECT quantity INTO ceiling FROM "SellerAllocationLine" WHERE id=NEW."lineId" FOR UPDATE;
 SELECT COALESCE(sum(fl.quantity),0) INTO used FROM "FulfillmentLine" fl JOIN "Fulfillment" f ON f.id=fl."fulfillmentId" WHERE fl."lineId"=NEW."lineId" AND f.state<>'CANCELED';
 SELECT count(*) INTO canceled FROM "ProtectedUnitCancellation" WHERE "lineId"=NEW."lineId";
 IF used+NEW.quantity>ceiling-canceled THEN RAISE EXCEPTION 'INVALID_SHIPMENT_QUANTITY'; END IF;RETURN NEW;
END $$;
CREATE FUNCTION protected_assign_fulfillment_units() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ceiling INTEGER; assigned INTEGER;
BEGIN
 SELECT quantity INTO ceiling FROM "SellerAllocationLine" WHERE id=NEW."lineId" FOR UPDATE;
 INSERT INTO "FulfillmentUnit" ("fulfillmentId","lineId",ordinal)
 SELECT NEW."fulfillmentId",NEW."lineId",n FROM generate_series(0,ceiling-1) n
 WHERE NOT EXISTS(SELECT 1 FROM "ProtectedUnitCancellation" c WHERE c."lineId"=NEW."lineId" AND c.ordinal=n)
 AND NOT EXISTS(SELECT 1 FROM "FulfillmentUnit" u JOIN "Fulfillment" f ON f.id=u."fulfillmentId" WHERE u."lineId"=NEW."lineId" AND u.ordinal=n AND f.state<>'CANCELED') ORDER BY n LIMIT NEW.quantity;
 GET DIAGNOSTICS assigned=ROW_COUNT;
 IF assigned<>NEW.quantity THEN RAISE EXCEPTION 'INVALID_SHIPMENT_QUANTITY'; END IF;RETURN NEW;
END $$;
CREATE FUNCTION protected_fulfillment_unit_source() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "Fulfillment" f WHERE f.id=NEW."fulfillmentId" AND f."createdXid"=txid_current() AND f.state='TRACKING_SUBMITTED')
 OR EXISTS(SELECT 1 FROM "ProtectedUnitCancellation" c WHERE c."lineId"=NEW."lineId" AND c.ordinal=NEW.ordinal)
 OR EXISTS(SELECT 1 FROM "FulfillmentUnit" u JOIN "Fulfillment" f ON f.id=u."fulfillmentId" WHERE u."lineId"=NEW."lineId" AND u.ordinal=NEW.ordinal AND f.state<>'CANCELED')
 THEN RAISE EXCEPTION 'INVALID_FULFILLMENT_UNIT'; END IF;RETURN NEW;
END $$;
CREATE TRIGGER protected_fulfillment_unit_source BEFORE INSERT ON "FulfillmentUnit" FOR EACH ROW EXECUTE FUNCTION protected_fulfillment_unit_source();
CREATE TRIGGER protected_assign_fulfillment_units AFTER INSERT ON "FulfillmentLine" FOR EACH ROW EXECUTE FUNCTION protected_assign_fulfillment_units();
CREATE TRIGGER protected_fulfillment_unit_immutable BEFORE UPDATE OR DELETE ON "FulfillmentUnit" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION protected_canceled_shipment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.state='CANCELED' AND NEW.state<>'CANCELED' THEN RAISE EXCEPTION 'CANCELED_SHIPMENT'; END IF;
 IF NEW.state='CANCELED' AND OLD.state<>'CANCELED' AND (OLD.state<>'TRACKING_SUBMITTED' OR NOT EXISTS(SELECT 1 FROM "FulfillmentUnit" u JOIN "ProtectedUnitCancellation" c ON c."lineId"=u."lineId" AND c.ordinal=u.ordinal AND c."createdXid"=txid_current() WHERE u."fulfillmentId"=NEW.id)) THEN RAISE EXCEPTION 'INVALID_SHIPMENT_CANCELLATION'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_canceled_shipment BEFORE UPDATE ON "Fulfillment" FOR EACH ROW EXECUTE FUNCTION protected_canceled_shipment();
COMMIT;
