CREATE TABLE "PhysicalOrderOperation" (
 "orderId" TEXT PRIMARY KEY REFERENCES "PhysicalOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "fulfillment" TEXT NOT NULL DEFAULT 'PAID' CHECK ("fulfillment" IN ('PAID','PROCESSING','PACKED','SHIPPED','DELIVERED','COMPLETED')),
 "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version">=0), "carrier" TEXT, "tracking" TEXT, "deliveryEvidence" TEXT, "updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK ("fulfillment" NOT IN ('SHIPPED','DELIVERED','COMPLETED') OR (length("carrier") BETWEEN 2 AND 120 AND length("tracking") BETWEEN 3 AND 120 AND "carrier" IS NOT NULL AND "tracking" IS NOT NULL)),
 CHECK ("fulfillment" NOT IN ('DELIVERED','COMPLETED') OR ("deliveryEvidence" IS NOT NULL AND length("deliveryEvidence") BETWEEN 5 AND 500))
);
CREATE TABLE "PhysicalRefund" (
 "id" TEXT PRIMARY KEY, "orderId" TEXT NOT NULL UNIQUE REFERENCES "PhysicalOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "status" TEXT NOT NULL DEFAULT 'REQUESTED' CHECK ("status" IN ('REQUESTED','APPROVED','REJECTED','SUCCEEDED')),
 "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version">=0), "amountMinor" BIGINT NOT NULL CHECK ("amountMinor">0), "currency" CHAR(3) NOT NULL,
 "policyVersion" TEXT NOT NULL, "provider" TEXT NOT NULL, "providerReference" TEXT NOT NULL, "providerEventId" TEXT, "payloadHash" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK ("status"<>'SUCCEEDED' OR ("providerEventId" IS NOT NULL AND "payloadHash" IS NOT NULL))
);
CREATE UNIQUE INDEX "PhysicalRefund_provider_providerEventId_key" ON "PhysicalRefund"("provider","providerEventId");
CREATE INDEX "PhysicalRefund_status_createdAt_idx" ON "PhysicalRefund"("status","createdAt");
CREATE TABLE "PhysicalOperationEvent" (
 "id" TEXT PRIMARY KEY, "orderId" TEXT NOT NULL REFERENCES "PhysicalOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "kind" TEXT NOT NULL, "before" TEXT NOT NULL, "after" TEXT NOT NULL, "reason" TEXT NOT NULL CHECK (length("reason") BETWEEN 5 AND 500),
 "requestId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "PhysicalOperationEvent_orderId_createdAt_idx" ON "PhysicalOperationEvent"("orderId","createdAt");
CREATE FUNCTION physical_operations_append_only() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'physical operation events are append-only'; END $$;
CREATE TRIGGER physical_operations_append_only BEFORE UPDATE OR DELETE ON "PhysicalOperationEvent" FOR EACH ROW EXECUTE FUNCTION physical_operations_append_only();
CREATE FUNCTION physical_refund_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'refund evidence is immutable'; END IF;
 IF (to_jsonb(NEW)-'status'-'version'-'providerEventId'-'payloadHash') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'version'-'providerEventId'-'payloadHash') THEN RAISE EXCEPTION 'refund snapshot is immutable'; END IF;
 IF OLD."status"='SUCCEEDED' AND to_jsonb(NEW) IS DISTINCT FROM to_jsonb(OLD) THEN RAISE EXCEPTION 'settled refund is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER physical_refund_immutable BEFORE UPDATE OR DELETE ON "PhysicalRefund" FOR EACH ROW EXECUTE FUNCTION physical_refund_immutable();

ALTER TABLE "PhysicalOrderItem" DROP CONSTRAINT "PhysicalOrderItem_state_check";
ALTER TABLE "PhysicalOrderItem" ADD CONSTRAINT "PhysicalOrderItem_state_check" CHECK ("state" IN ('RESERVED','COMMITTED','RELEASED','FULFILLED'));
