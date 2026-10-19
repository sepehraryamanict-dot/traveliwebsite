CREATE TABLE "PhotoOffer" (
 "id" TEXT PRIMARY KEY,"galleryItemId" TEXT NOT NULL UNIQUE REFERENCES "GalleryItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "definition" JSONB NOT NULL CHECK(jsonb_typeof("definition")='object'),"state" TEXT NOT NULL DEFAULT 'Draft' CHECK("state" IN ('Draft','Review','Published','Unpublished','Archived')),
 "version" INTEGER NOT NULL DEFAULT 1 CHECK("version">0),"createdById" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "publishedRevisionId" TEXT,"publishedAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK (("publishedRevisionId" IS NULL)=("publishedAt" IS NULL)),
 CHECK ("state"<>'Published' OR "publishedRevisionId" IS NOT NULL),
 CHECK ("state" NOT IN ('Unpublished','Archived') OR "publishedRevisionId" IS NULL)
);
CREATE INDEX "PhotoOffer_updatedAt_id_idx" ON "PhotoOffer"("updatedAt","id");
CREATE TABLE "PhotoOfferRevision" (
 "id" TEXT PRIMARY KEY,"offerId" TEXT NOT NULL REFERENCES "PhotoOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "version" INTEGER NOT NULL CHECK("version">0),"state" TEXT NOT NULL CHECK("state" IN ('Draft','Review','Published','Unpublished','Archived')),
 "definition" JSONB NOT NULL CHECK(jsonb_typeof("definition")='object'),
 "originalMediaId" TEXT NOT NULL REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "authorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("offerId","version"),UNIQUE("offerId","id"),CHECK("definition"->>'originalMediaId'="originalMediaId")
);
ALTER TABLE "PhotoOffer" ADD CONSTRAINT "PhotoOffer_id_publishedRevisionId_fkey" FOREIGN KEY("id","publishedRevisionId") REFERENCES "PhotoOfferRevision"("offerId","id") ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE TABLE "PhotoOrder" (
 "id" TEXT PRIMARY KEY,"number" TEXT NOT NULL UNIQUE,"userId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "offerId" TEXT NOT NULL REFERENCES "PhotoOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,"revisionId" TEXT NOT NULL,
 "originalMediaId" TEXT NOT NULL REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "idempotencyKey" TEXT NOT NULL,"requestHash" TEXT NOT NULL,"snapshot" JSONB NOT NULL CHECK(jsonb_typeof("snapshot")='object'),
 "subtotalMinor" BIGINT NOT NULL CHECK("subtotalMinor">0),"taxMinor" BIGINT NOT NULL CHECK("taxMinor">=0),"amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),
 "currency" CHAR(3) NOT NULL CHECK("currency" ~ '^[A-Z]{3}$'),"policyVersion" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK("status" IN ('PENDING','PAID','CANCELED','EXPIRED','FAILED')),
 "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING' CHECK("paymentStatus" IN ('PENDING','PAID','FAILED','REFUND_REQUIRED')),
 "provider" TEXT NOT NULL,"providerReference" TEXT NOT NULL UNIQUE,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"expiresAt" TIMESTAMP(3) NOT NULL,
 UNIQUE("userId","idempotencyKey"),UNIQUE("id","userId","offerId"),
 FOREIGN KEY("offerId","revisionId") REFERENCES "PhotoOfferRevision"("offerId","id") ON DELETE RESTRICT ON UPDATE NO ACTION,
 CHECK("amountMinor"="subtotalMinor"+"taxMinor"),CHECK("snapshot"->>'offerId'="offerId" AND "snapshot"->>'revisionId'="revisionId"),
 CHECK("snapshot"->'definition'->>'originalMediaId'="originalMediaId"),
 CHECK("snapshot"->>'amountMinor'="amountMinor"::text AND "snapshot"->>'currency'="currency")
);
CREATE INDEX "PhotoOrder_userId_createdAt_id_idx" ON "PhotoOrder"("userId","createdAt","id");
CREATE INDEX "PhotoOrder_status_expiresAt_idx" ON "PhotoOrder"("status","expiresAt");
CREATE TABLE "PhotoPaymentEvent" (
 "id" TEXT PRIMARY KEY,"orderId" TEXT NOT NULL REFERENCES "PhotoOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "provider" TEXT NOT NULL,"eventId" TEXT NOT NULL,"payloadHash" TEXT NOT NULL,"outcome" TEXT NOT NULL CHECK("outcome" IN ('success','failed')),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE("provider","eventId")
);
CREATE INDEX "PhotoPaymentEvent_orderId_idx" ON "PhotoPaymentEvent"("orderId");
CREATE TABLE "PhotoLicense" (
 "id" TEXT PRIMARY KEY,"orderId" TEXT NOT NULL UNIQUE,"userId" TEXT NOT NULL,"offerId" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK("status" IN ('ACTIVE','REVOKED')),
 "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"firstDownloadedAt" TIMESTAMP(3),"revokedAt" TIMESTAMP(3),
 FOREIGN KEY("orderId","userId","offerId") REFERENCES "PhotoOrder"("id","userId","offerId") ON DELETE RESTRICT ON UPDATE NO ACTION,
 CHECK (("status"='REVOKED')=("revokedAt" IS NOT NULL)),UNIQUE("orderId","userId","offerId")
);
CREATE UNIQUE INDEX "PhotoLicense_one_active_owner_offer" ON "PhotoLicense"("userId","offerId") WHERE "status"='ACTIVE';
CREATE INDEX "PhotoLicense_userId_acquiredAt_id_idx" ON "PhotoLicense"("userId","acquiredAt","id");
CREATE TABLE "PhotoRefund" (
 "id" TEXT PRIMARY KEY,"orderId" TEXT NOT NULL UNIQUE REFERENCES "PhotoOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "status" TEXT NOT NULL DEFAULT 'REQUESTED' CHECK("status" IN ('REQUESTED','APPROVED','REJECTED','SUCCEEDED')),"version" INTEGER NOT NULL DEFAULT 0 CHECK("version">=0),
 "amountMinor" BIGINT NOT NULL CHECK("amountMinor">0),"currency" CHAR(3) NOT NULL CHECK("currency" ~ '^[A-Z]{3}$'),"policyVersion" TEXT NOT NULL,
 "provider" TEXT NOT NULL,"providerReference" TEXT NOT NULL,"providerEventId" TEXT,"payloadHash" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK("status"<>'SUCCEEDED' OR ("providerEventId" IS NOT NULL AND "payloadHash" IS NOT NULL)),UNIQUE("provider","providerEventId")
);
CREATE INDEX "PhotoRefund_status_createdAt_idx" ON "PhotoRefund"("status","createdAt");
CREATE FUNCTION reject_photo_evidence_mutation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Photo evidence is append-only'; END $$;
CREATE TRIGGER photo_revision_append_only BEFORE UPDATE OR DELETE ON "PhotoOfferRevision" FOR EACH ROW EXECUTE FUNCTION reject_photo_evidence_mutation();
CREATE TRIGGER photo_payment_append_only BEFORE UPDATE OR DELETE ON "PhotoPaymentEvent" FOR EACH ROW EXECUTE FUNCTION reject_photo_evidence_mutation();
CREATE FUNCTION photo_order_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Photo financial evidence is immutable'; END IF;
 IF (to_jsonb(NEW)-'status'-'paymentStatus') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'paymentStatus') THEN RAISE EXCEPTION 'Photo financial snapshot is immutable'; END IF;
 IF (OLD."status"='PAID' AND NEW."status"<>'PAID') OR (OLD."paymentStatus"='PAID' AND NEW."paymentStatus"<>'PAID') THEN RAISE EXCEPTION 'Paid photo financial truth is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER photo_order_immutable BEFORE UPDATE OR DELETE ON "PhotoOrder" FOR EACH ROW EXECUTE FUNCTION photo_order_immutable();
CREATE FUNCTION photo_license_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Photo acquisition evidence is immutable'; END IF;
 IF TG_OP='INSERT' THEN
  IF NOT EXISTS(SELECT 1 FROM "PhotoOrder" o JOIN users u ON u.id=o."userId" WHERE o.id=NEW."orderId" AND o."userId"=NEW."userId" AND o."offerId"=NEW."offerId" AND o.status='PAID' AND o."paymentStatus"='PAID' AND u."deletedAt" IS NULL) THEN RAISE EXCEPTION 'Photo license requires verified owned payment'; END IF;
 ELSE
  IF (to_jsonb(NEW)-'status'-'firstDownloadedAt'-'revokedAt') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'firstDownloadedAt'-'revokedAt') THEN RAISE EXCEPTION 'Photo acquisition snapshot is immutable'; END IF;
  IF OLD."firstDownloadedAt" IS NOT NULL AND NEW."firstDownloadedAt" IS DISTINCT FROM OLD."firstDownloadedAt" THEN RAISE EXCEPTION 'Photo download evidence is immutable'; END IF;
  IF OLD.status='REVOKED' AND to_jsonb(NEW) IS DISTINCT FROM to_jsonb(OLD) THEN RAISE EXCEPTION 'Revoked photo license is immutable'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER photo_license_guard BEFORE INSERT OR UPDATE OR DELETE ON "PhotoLicense" FOR EACH ROW EXECUTE FUNCTION photo_license_guard();
CREATE FUNCTION photo_refund_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Photo refund evidence is immutable'; END IF;
 IF (to_jsonb(NEW)-'status'-'version'-'providerEventId'-'payloadHash') IS DISTINCT FROM (to_jsonb(OLD)-'status'-'version'-'providerEventId'-'payloadHash') THEN RAISE EXCEPTION 'Photo refund snapshot is immutable'; END IF;
 IF OLD.status='SUCCEEDED' AND to_jsonb(NEW) IS DISTINCT FROM to_jsonb(OLD) THEN RAISE EXCEPTION 'Settled photo refund is immutable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER photo_refund_immutable BEFORE UPDATE OR DELETE ON "PhotoRefund" FOR EACH ROW EXECUTE FUNCTION photo_refund_immutable();
