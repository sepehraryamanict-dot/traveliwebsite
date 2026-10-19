CREATE TABLE "SouvenirProfile" (
    "productId" TEXT NOT NULL,
    "destinationSlug" TEXT NOT NULL,
    "destinationName" TEXT NOT NULL,
    "maker" TEXT NOT NULL,
    "originStory" TEXT NOT NULL,
    "productionMethod" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "authenticityStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "authenticityEvidence" TEXT,
    "food" JSONB,
    CONSTRAINT "SouvenirProfile_pkey" PRIMARY KEY ("productId")
);

CREATE INDEX "SouvenirProfile_destinationSlug_idx" ON "SouvenirProfile"("destinationSlug");
ALTER TABLE "SouvenirProfile" ADD CONSTRAINT "SouvenirProfile_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SouvenirProfile" ADD CONSTRAINT "SouvenirProfile_kind_check" CHECK ("kind" IN ('HANDCRAFT', 'REGIONAL_GIFT', 'FOOD', 'LOCAL_ART', 'CULTURAL', 'LIMITED_COLLECTION', 'MEMORABILIA'));
ALTER TABLE "SouvenirProfile" ADD CONSTRAINT "SouvenirProfile_authenticity_check" CHECK ("authenticityStatus" IN ('UNVERIFIED', 'VERIFIED') AND ("authenticityStatus" <> 'VERIFIED' OR NULLIF("authenticityEvidence", '') IS NOT NULL));
