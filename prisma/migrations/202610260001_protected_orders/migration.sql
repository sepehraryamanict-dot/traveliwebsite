BEGIN;
-- Additive extension: legacy receipts retain discount=0 and all original evidence.
ALTER TABLE "PhysicalOrder" ADD COLUMN "discountMinor" BIGINT NOT NULL DEFAULT 0 CHECK ("discountMinor">=0);
ALTER TABLE "PhysicalOrder" DROP CONSTRAINT "PhysicalOrder_money";
ALTER TABLE "PhysicalOrder" ADD CONSTRAINT "PhysicalOrder_money" CHECK ("subtotalMinor">0 AND "taxMinor">=0 AND "shippingMinor">=0 AND "discountMinor"<="subtotalMinor" AND "amountMinor"::numeric="subtotalMinor"::numeric+"taxMinor"::numeric+"shippingMinor"::numeric-"discountMinor"::numeric);
CREATE TABLE "ProtectionPolicyRevision" (
 id TEXT PRIMARY KEY,scope TEXT NOT NULL CHECK(scope IN ('TEST_ONLY','REAL')),state TEXT NOT NULL CHECK(state IN ('DRAFT','APPROVED','ACTIVE','RETIRED')),
 definition JSONB NOT NULL CHECK(jsonb_typeof(definition)='object'),version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),
 "createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"approvedById" TEXT REFERENCES users(id) ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(scope='TEST_ONLY' OR state NOT IN ('APPROVED','ACTIVE') OR "approvedById" IS NOT NULL)
);
CREATE TABLE "ProtectedOrder" (
 "orderId" TEXT PRIMARY KEY REFERENCES "PhysicalOrder"(id) ON DELETE RESTRICT,
 "policyRevisionId" TEXT NOT NULL REFERENCES "ProtectionPolicyRevision"(id) ON DELETE RESTRICT,
 "policySnapshot" JSONB NOT NULL CHECK(jsonb_typeof("policySnapshot")='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "SellerAllocation" (
 id TEXT PRIMARY KEY,"orderId" TEXT NOT NULL REFERENCES "ProtectedOrder"("orderId") ON DELETE RESTRICT,
 "partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT,"profileRevisionId" TEXT NOT NULL,
 "partnerSnapshot" JSONB NOT NULL CHECK(jsonb_typeof("partnerSnapshot")='object'),currency CHAR(3) NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),"partnerMinor" BIGINT NOT NULL CHECK("partnerMinor">=0),"platformMinor" BIGINT NOT NULL CHECK("platformMinor">=0),"reserveMinor" BIGINT NOT NULL CHECK("reserveMinor">=0 AND "reserveMinor"<="partnerMinor"),
 "financialSnapshot" JSONB NOT NULL CHECK(jsonb_typeof("financialSnapshot")='object'),
 state TEXT NOT NULL DEFAULT 'AWAITING_ACCEPTANCE' CHECK(state IN ('AWAITING_ACCEPTANCE','ACCEPTED','REJECTED','ACCEPTANCE_EXPIRED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),"acceptBy" TIMESTAMP(3),"acceptedAt" TIMESTAMP(3),"shipBy" TIMESTAMP(3),"deliveredAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("partnerId","profileRevisionId") REFERENCES "PartnerProfileRevision"("partnerId",id) ON DELETE RESTRICT,
 UNIQUE("orderId","partnerId"),UNIQUE(id,"orderId"),CHECK("partnerMinor"::numeric+"platformMinor"::numeric="amountMinor"::numeric)
);
CREATE INDEX "SellerAllocation_partnerId_createdAt_id_idx" ON "SellerAllocation"("partnerId","createdAt",id);
CREATE INDEX "SellerAllocation_profileRevisionId_idx" ON "SellerAllocation"("profileRevisionId");
CREATE TABLE "SellerAllocationLine" (
 id TEXT PRIMARY KEY,"allocationId" TEXT NOT NULL,"orderId" TEXT NOT NULL,"productId" TEXT NOT NULL,
 "listingRevisionId" TEXT NOT NULL REFERENCES "PartnerListingRevision"(id) ON DELETE RESTRICT,
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 99),"amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),
 "partnerMinor" BIGINT NOT NULL CHECK("partnerMinor">=0),"platformMinor" BIGINT NOT NULL CHECK("platformMinor">=0),"reserveMinor" BIGINT NOT NULL CHECK("reserveMinor">=0 AND "reserveMinor"<="partnerMinor"),
 FOREIGN KEY("allocationId","orderId") REFERENCES "SellerAllocation"(id,"orderId") ON DELETE RESTRICT,
 FOREIGN KEY("orderId","productId") REFERENCES "PhysicalOrderItem"("orderId","productId") ON DELETE RESTRICT,
 UNIQUE("orderId","productId"),UNIQUE(id,"allocationId"),CHECK("partnerMinor"::numeric+"platformMinor"::numeric="amountMinor"::numeric)
);
CREATE INDEX "SellerAllocationLine_allocationId_idx" ON "SellerAllocationLine"("allocationId");
CREATE INDEX "SellerAllocationLine_productId_idx" ON "SellerAllocationLine"("productId");
CREATE INDEX "SellerAllocationLine_listingRevisionId_idx" ON "SellerAllocationLine"("listingRevisionId");
CREATE TABLE "Fulfillment" (
 id TEXT PRIMARY KEY,"allocationId" TEXT NOT NULL REFERENCES "SellerAllocation"(id) ON DELETE RESTRICT,
 carrier TEXT NOT NULL CHECK(length(carrier) BETWEEN 2 AND 120),tracking TEXT NOT NULL CHECK(length(tracking) BETWEEN 3 AND 120),
 state TEXT NOT NULL DEFAULT 'TRACKING_SUBMITTED' CHECK(state IN ('TRACKING_SUBMITTED','CARRIER_ACCEPTED','IN_TRANSIT','DELIVERED')),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),"createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 "deliveredAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(id,"allocationId")
);
CREATE INDEX "Fulfillment_allocationId_createdAt_id_idx" ON "Fulfillment"("allocationId","createdAt",id);
CREATE INDEX "Fulfillment_createdById_idx" ON "Fulfillment"("createdById");
CREATE TABLE "FulfillmentLine" (
 "fulfillmentId" TEXT NOT NULL,"allocationId" TEXT NOT NULL,"lineId" TEXT NOT NULL,quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 99),
 FOREIGN KEY("fulfillmentId","allocationId") REFERENCES "Fulfillment"(id,"allocationId") ON DELETE RESTRICT,
 FOREIGN KEY("lineId","allocationId") REFERENCES "SellerAllocationLine"(id,"allocationId") ON DELETE RESTRICT,
 PRIMARY KEY("fulfillmentId","lineId")
);
CREATE INDEX "FulfillmentLine_lineId_idx" ON "FulfillmentLine"("lineId");
CREATE INDEX "FulfillmentLine_allocationId_idx" ON "FulfillmentLine"("allocationId");
CREATE TABLE "FulfillmentEvent" (
 id TEXT PRIMARY KEY,"fulfillmentId" TEXT NOT NULL REFERENCES "Fulfillment"(id) ON DELETE RESTRICT,
 provider TEXT NOT NULL,"providerEventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 kind TEXT NOT NULL CHECK(kind IN ('CARRIER_ACCEPTED','IN_TRANSIT','DELIVERED')),provenance TEXT NOT NULL CHECK(provenance IN ('CARRIER_VERIFIED','OPERATOR_REVIEW','BUYER_CONFIRMED')),
 "actorId" TEXT REFERENCES users(id) ON DELETE RESTRICT,proof TEXT NOT NULL CHECK(length(proof) BETWEEN 5 AND 500),"occurredAt" TIMESTAMP(3) NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(provider,"providerEventId")
);
CREATE INDEX "FulfillmentEvent_fulfillmentId_idx" ON "FulfillmentEvent"("fulfillmentId");
CREATE INDEX "FulfillmentEvent_actorId_idx" ON "FulfillmentEvent"("actorId");
CREATE TABLE "ProtectedCommand" (
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"requestKey" TEXT NOT NULL,"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 "orderId" TEXT NOT NULL REFERENCES "ProtectedOrder"("orderId") ON DELETE RESTRICT,result JSONB NOT NULL CHECK(jsonb_typeof(result)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY("actorId","requestKey")
);
CREATE INDEX "ProtectedCommand_orderId_idx" ON "ProtectedCommand"("orderId");
CREATE TABLE "ProtectedEvent" (
 id TEXT PRIMARY KEY,"orderId" TEXT NOT NULL REFERENCES "ProtectedOrder"("orderId") ON DELETE RESTRICT,
 "allocationId" TEXT REFERENCES "SellerAllocation"(id) ON DELETE RESTRICT,"actorId" TEXT REFERENCES users(id) ON DELETE RESTRICT,
 action TEXT NOT NULL,metadata JSONB NOT NULL CHECK(jsonb_typeof(metadata)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProtectedEvent_orderId_createdAt_idx" ON "ProtectedEvent"("orderId","createdAt");
CREATE INDEX "ProtectedEvent_allocationId_idx" ON "ProtectedEvent"("allocationId");
CREATE INDEX "ProtectedEvent_actorId_idx" ON "ProtectedEvent"("actorId");
CREATE FUNCTION protected_immutable() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'protected evidence is immutable'; END $$;
CREATE TRIGGER protected_order_immutable BEFORE UPDATE OR DELETE ON "ProtectedOrder" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER protected_line_immutable BEFORE UPDATE OR DELETE ON "SellerAllocationLine" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER protected_command_immutable BEFORE UPDATE OR DELETE ON "ProtectedCommand" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER protected_event_immutable BEFORE UPDATE OR DELETE ON "ProtectedEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER fulfillment_line_immutable BEFORE UPDATE OR DELETE ON "FulfillmentLine" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE TRIGGER fulfillment_event_immutable BEFORE UPDATE OR DELETE ON "FulfillmentEvent" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
CREATE FUNCTION protected_mutable_state_only() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE allowed TEXT[];
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'protected snapshot is immutable'; END IF;
 allowed:=CASE TG_TABLE_NAME WHEN 'SellerAllocation' THEN ARRAY['state','version','acceptBy','acceptedAt','shipBy','deliveredAt','updatedAt'] WHEN 'Fulfillment' THEN ARRAY['state','version','deliveredAt'] ELSE ARRAY['state','version','approvedById'] END;
 IF (to_jsonb(NEW)-allowed) IS DISTINCT FROM (to_jsonb(OLD)-allowed) THEN RAISE EXCEPTION 'protected snapshot is immutable'; END IF; RETURN NEW;
END $$;
CREATE TRIGGER protected_allocation_snapshot BEFORE UPDATE OR DELETE ON "SellerAllocation" FOR EACH ROW EXECUTE FUNCTION protected_mutable_state_only();
CREATE TRIGGER protected_fulfillment_snapshot BEFORE UPDATE OR DELETE ON "Fulfillment" FOR EACH ROW EXECUTE FUNCTION protected_mutable_state_only();
CREATE TRIGGER protected_policy_snapshot BEFORE UPDATE OR DELETE ON "ProtectionPolicyRevision" FOR EACH ROW EXECUTE FUNCTION protected_mutable_state_only();
CREATE FUNCTION protected_legacy_operation_denied() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF EXISTS(SELECT 1 FROM "ProtectedOrder" WHERE "orderId"=NEW."orderId") THEN RAISE EXCEPTION 'PROTECTED_WORKFLOW_REQUIRED'; END IF; RETURN NEW; END $$;
CREATE TRIGGER protected_no_legacy_fulfillment BEFORE INSERT OR UPDATE ON "PhysicalOrderOperation" FOR EACH ROW EXECUTE FUNCTION protected_legacy_operation_denied();
CREATE TRIGGER protected_no_legacy_refund BEFORE INSERT OR UPDATE ON "PhysicalRefund" FOR EACH ROW EXECUTE FUNCTION protected_legacy_operation_denied();
CREATE FUNCTION protected_line_binding() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "SellerAllocation" a JOIN "PhysicalOrderItem" i ON i."orderId"=a."orderId" JOIN "PartnerListingRevision" r ON r.id=NEW."listingRevisionId" JOIN "PartnerListing" l ON l.id=r."listingId" WHERE a.id=NEW."allocationId" AND i."productId"=NEW."productId" AND i.quantity=NEW.quantity AND l."productId"=i."productId" AND r."productRevisionId"=i.snapshot->>'publishedRevisionId' AND r."partnerId"=a."partnerId" AND r."profileRevisionId"=a."profileRevisionId") THEN RAISE EXCEPTION 'INVALID_SUPPLIER_LINE'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_line_binding BEFORE INSERT ON "SellerAllocationLine" FOR EACH ROW EXECUTE FUNCTION protected_line_binding();
CREATE FUNCTION protected_shipment_ceiling() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ceiling INTEGER; used INTEGER;
BEGIN
 SELECT quantity INTO ceiling FROM "SellerAllocationLine" WHERE id=NEW."lineId" FOR UPDATE;
 SELECT COALESCE(sum(quantity),0) INTO used FROM "FulfillmentLine" WHERE "lineId"=NEW."lineId";
 IF used+NEW.quantity>ceiling THEN RAISE EXCEPTION 'INVALID_SHIPMENT_QUANTITY'; END IF;RETURN NEW;
END $$;
CREATE TRIGGER protected_shipment_ceiling BEFORE INSERT ON "FulfillmentLine" FOR EACH ROW EXECUTE FUNCTION protected_shipment_ceiling();
-- Deferred because a single atomic confirmation inserts parent, allocations and
-- lines in sequence. A partial/broken graph must never survive COMMIT.
CREATE FUNCTION protected_totals_check() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent "PhysicalOrder"%ROWTYPE;
BEGIN
 SELECT * INTO parent FROM "PhysicalOrder" WHERE id=NEW."orderId";
 IF NOT EXISTS(SELECT 1 FROM "ProtectedOrder" WHERE "orderId"=parent.id) THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM "SellerAllocation" WHERE "orderId"=parent.id)
 OR (SELECT COALESCE(sum("amountMinor"),0) FROM "SellerAllocation" WHERE "orderId"=parent.id)<>parent."amountMinor"
 OR EXISTS(SELECT 1 FROM "SellerAllocation" WHERE "orderId"=parent.id AND currency<>parent.currency)
 OR (SELECT count(*) FROM "SellerAllocationLine" WHERE "orderId"=parent.id)<>(SELECT count(*) FROM "PhysicalOrderItem" WHERE "orderId"=parent.id)
 OR EXISTS(SELECT 1 FROM "SellerAllocation" a LEFT JOIN "SellerAllocationLine" l ON l."allocationId"=a.id WHERE a."orderId"=parent.id GROUP BY a.id HAVING count(l.id)=0 OR COALESCE(sum(l."amountMinor"),0)<>a."amountMinor" OR COALESCE(sum(l."partnerMinor"),0)<>a."partnerMinor" OR COALESCE(sum(l."platformMinor"),0)<>a."platformMinor" OR COALESCE(sum(l."reserveMinor"),0)<>a."reserveMinor")
 THEN RAISE EXCEPTION 'UNBALANCED_PROTECTED_ORDER'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER protected_order_totals AFTER INSERT ON "ProtectedOrder" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_totals_check();
CREATE CONSTRAINT TRIGGER protected_allocation_totals AFTER INSERT OR UPDATE ON "SellerAllocation" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_totals_check();
CREATE CONSTRAINT TRIGGER protected_line_totals AFTER INSERT ON "SellerAllocationLine" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_totals_check();
COMMIT;
