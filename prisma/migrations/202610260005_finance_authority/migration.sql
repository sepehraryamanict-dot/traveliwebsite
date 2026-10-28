BEGIN;
CREATE TABLE "FinanceAuthorityRevision" (
 id TEXT PRIMARY KEY,"userId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,"actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 version INTEGER NOT NULL CHECK(version>0),enabled BOOLEAN NOT NULL,reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 1000),
 "requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC',CURRENT_TIMESTAMP),UNIQUE("userId",version),UNIQUE("actorId","requestKey")
);
CREATE INDEX "FinanceAuthorityRevision_actorId_idx" ON "FinanceAuthorityRevision"("actorId");
CREATE TRIGGER finance_authority_immutable BEFORE UPDATE OR DELETE ON "FinanceAuthorityRevision" FOR EACH ROW EXECUTE FUNCTION protected_immutable();
COMMIT;
