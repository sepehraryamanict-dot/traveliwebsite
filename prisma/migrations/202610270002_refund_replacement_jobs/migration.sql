BEGIN;
ALTER TABLE "ProtectedRefundJob" DROP CONSTRAINT "ProtectedRefundJob_intentId_key";
ALTER TABLE "ProtectedRefundJob" ADD COLUMN generation INTEGER NOT NULL DEFAULT 1 CHECK(generation>0);
ALTER TABLE "ProtectedRefundJob" ADD COLUMN "predecessorId" TEXT UNIQUE REFERENCES "ProtectedRefundJob"(id) ON DELETE RESTRICT;
ALTER TABLE "ProtectedRefundJob" ADD CONSTRAINT "ProtectedRefundJob_intentId_generation_key" UNIQUE("intentId",generation);
CREATE UNIQUE INDEX "ProtectedRefundJob_one_live_intent" ON "ProtectedRefundJob"("intentId") WHERE state<>'FAILED';
CREATE FUNCTION protected_refund_replacement() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE previous "ProtectedRefundJob"%ROWTYPE;
BEGIN
 IF NEW.generation=1 THEN
  IF NEW."predecessorId" IS NOT NULL THEN RAISE EXCEPTION 'INVALID_REFUND_GENERATION'; END IF;
 ELSE
  SELECT * INTO previous FROM "ProtectedRefundJob" WHERE id=NEW."predecessorId";
  IF previous.id IS NULL OR previous."intentId"<>NEW."intentId" OR previous.provider<>NEW.provider OR previous.generation+1<>NEW.generation OR previous.state<>'FAILED'
   OR NOT EXISTS(SELECT 1 FROM "ProtectedRefundProviderEvent" WHERE "jobId"=previous.id AND outcome='FAILED') THEN RAISE EXCEPTION 'VERIFIED_TERMINAL_FAILURE_REQUIRED'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_refund_replacement BEFORE INSERT ON "ProtectedRefundJob" FOR EACH ROW EXECUTE FUNCTION protected_refund_replacement();
COMMIT;
