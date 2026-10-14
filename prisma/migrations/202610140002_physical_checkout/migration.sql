CREATE TABLE "PhysicalOrder" (
 "id" TEXT PRIMARY KEY, "number" TEXT NOT NULL UNIQUE,
 "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "idempotencyKey" TEXT NOT NULL, "requestHash" TEXT NOT NULL,
 "snapshot" JSONB NOT NULL, "shipping" JSONB NOT NULL,
 "subtotalMinor" BIGINT NOT NULL, "taxMinor" BIGINT NOT NULL, "shippingMinor" BIGINT NOT NULL,
 "amountMinor" BIGINT NOT NULL, "currency" CHAR(3) NOT NULL, "policyVersion" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'PENDING', "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
 "provider" TEXT NOT NULL, "providerReference" TEXT NOT NULL UNIQUE,
 "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "PhysicalOrder_money" CHECK ("subtotalMinor">0 AND "taxMinor">=0 AND "shippingMinor">=0 AND "amountMinor"::numeric="subtotalMinor"::numeric+"taxMinor"::numeric+"shippingMinor"::numeric),
 CONSTRAINT "PhysicalOrder_status" CHECK ("status" IN ('PENDING','PAID','FAILED','CANCELED','EXPIRED')),
 CONSTRAINT "PhysicalOrder_payment" CHECK ("paymentStatus" IN ('PENDING','PAID','FAILED','REFUND_REQUIRED')),
 CONSTRAINT "PhysicalOrder_expiry" CHECK ("expiresAt">"createdAt")
);
CREATE UNIQUE INDEX "PhysicalOrder_userId_idempotencyKey_key" ON "PhysicalOrder"("userId","idempotencyKey");
CREATE INDEX "PhysicalOrder_userId_createdAt_idx" ON "PhysicalOrder"("userId","createdAt");
CREATE INDEX "PhysicalOrder_status_expiresAt_idx" ON "PhysicalOrder"("status","expiresAt");
CREATE TABLE "PhysicalOrderItem" (
 "orderId" TEXT NOT NULL REFERENCES "PhysicalOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "productId" TEXT NOT NULL REFERENCES "Stock"("productId") ON DELETE RESTRICT ON UPDATE CASCADE,
 "quantity" INTEGER NOT NULL CHECK ("quantity" BETWEEN 1 AND 99), "snapshot" JSONB NOT NULL,
 "state" TEXT NOT NULL DEFAULT 'RESERVED' CHECK ("state" IN ('RESERVED','COMMITTED','RELEASED')),
 PRIMARY KEY ("orderId","productId")
);
CREATE INDEX "PhysicalOrderItem_productId_idx" ON "PhysicalOrderItem"("productId");
CREATE TABLE "PhysicalPaymentEvent" (
 "id" TEXT PRIMARY KEY, "provider" TEXT NOT NULL, "eventId" TEXT NOT NULL, "payloadHash" TEXT NOT NULL,
 "orderId" TEXT NOT NULL REFERENCES "PhysicalOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "outcome" TEXT NOT NULL CHECK ("outcome" IN ('success','failed')), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "PhysicalPaymentEvent_provider_eventId_key" ON "PhysicalPaymentEvent"("provider","eventId");
CREATE INDEX "PhysicalPaymentEvent_orderId_idx" ON "PhysicalPaymentEvent"("orderId");
CREATE FUNCTION physical_order_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'physical financial records are immutable'; END IF;
 IF (to_jsonb(NEW)-'status'-'paymentStatus') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'paymentStatus') THEN RAISE EXCEPTION 'physical order snapshot is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER physical_order_immutable BEFORE UPDATE OR DELETE ON "PhysicalOrder" FOR EACH ROW EXECUTE FUNCTION physical_order_immutable();
CREATE FUNCTION physical_item_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'physical order items are immutable'; END IF;
 IF (to_jsonb(NEW)-'state') IS DISTINCT FROM (to_jsonb(OLD)-'state') THEN RAISE EXCEPTION 'physical item snapshot is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER physical_item_immutable BEFORE UPDATE OR DELETE ON "PhysicalOrderItem" FOR EACH ROW EXECUTE FUNCTION physical_item_immutable();
CREATE FUNCTION physical_event_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'physical payment events are immutable'; END $$;
CREATE TRIGGER physical_event_immutable BEFORE UPDATE OR DELETE ON "PhysicalPaymentEvent" FOR EACH ROW EXECUTE FUNCTION physical_event_immutable();
