-- Approved RRR-DEC-002: a separate review for each purchased order/product.
-- Approved RRR-DEC-004: immediate publication of NEW reviews; later admin hiding.
-- Preserve legacy rows and their unknown publication history. Do not backfill.
BEGIN;

CREATE UNIQUE INDEX "ProductRating_qualifyingOrderId_productId_key"
  ON "ProductRating"("qualifyingOrderId", "productId");
CREATE INDEX "ProductRating_userId_idx" ON "ProductRating"("userId");
DROP INDEX "ProductRating_userId_productId_key";

ALTER TABLE "ProductRating"
  ADD COLUMN "body" TEXT,
  ADD COLUMN "visibility" TEXT;

ALTER TABLE "ProductRating"
  ADD CONSTRAINT "ProductRating_body_length" CHECK (char_length("body") <= 4000),
  ADD CONSTRAINT "ProductRating_visibility_allowed" CHECK ("visibility" IN ('PUBLISHED', 'HIDDEN'));

-- Set the default AFTER adding the nullable column so old rows remain NULL.
ALTER TABLE "ProductRating" ALTER COLUMN "visibility" SET DEFAULT 'PUBLISHED';

COMMIT;
