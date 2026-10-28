BEGIN;
-- Explicit simulated bank boundary. No real transfer or production provider.
-- Deliberately independent of application transaction/FKs for timeout reconciliation.
CREATE TABLE "ProtectedLabReceipt" (
 kind TEXT NOT NULL CHECK(kind IN ('PAYOUT','REFUND')),"jobId" TEXT NOT NULL,
 "requestHash" TEXT NOT NULL CHECK("requestHash" ~ '^[a-f0-9]{64}$'),payload JSONB NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),PRIMARY KEY(kind,"jobId")
);
CREATE TRIGGER protected_lab_receipt_immutable BEFORE UPDATE OR DELETE ON "ProtectedLabReceipt" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
COMMIT;
