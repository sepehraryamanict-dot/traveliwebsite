-- CreateEnum
CREATE TYPE "ProductStorefront" AS ENUM ('JEWELI', 'TRAVEL_SHOP');

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL,
    "storefront" "ProductStorefront" NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "storefront" "ProductStorefront" NOT NULL,
    "categoryId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "specifications" JSONB NOT NULL DEFAULT '[]',
    "brand" TEXT,
    "warranty" TEXT,
    "priceMinor" BIGINT,
    "currency" CHAR(3) NOT NULL DEFAULT 'IRR',
    "mediaId" TEXT,
    "seedOnly" BOOLEAN NOT NULL DEFAULT false,
    "state" TEXT NOT NULL DEFAULT 'Draft',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "publishedRevisionId" TEXT,
    "publishedSlug" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductRevision" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "state" TEXT NOT NULL,
    "definition" JSONB NOT NULL,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductRevision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_storefront_slug_key" ON "ProductCategory"("storefront", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_id_storefront_key" ON "ProductCategory"("id", "storefront");

-- CreateIndex
CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "Product_storefront_slug_key" ON "Product"("storefront", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Product_storefront_publishedSlug_key" ON "Product"("storefront", "publishedSlug");

-- CreateIndex
CREATE UNIQUE INDEX "ProductRevision_productId_version_key" ON "ProductRevision"("productId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "ProductRevision_productId_id_key" ON "ProductRevision"("productId", "id");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_storefront_fkey" FOREIGN KEY ("categoryId", "storefront") REFERENCES "ProductCategory"("id", "storefront") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_id_publishedRevisionId_fkey" FOREIGN KEY ("id", "publishedRevisionId") REFERENCES "ProductRevision"("productId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ProductRevision" ADD CONSTRAINT "ProductRevision_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductRevision" ADD CONSTRAINT "ProductRevision_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Exact monetary and publication integrity, independent of application validation.
ALTER TABLE "Product" ADD CONSTRAINT "Product_price_nonnegative" CHECK ("priceMinor" IS NULL OR "priceMinor" >= 0);
ALTER TABLE "Product" ADD CONSTRAINT "Product_version_positive" CHECK (version > 0);
ALTER TABLE "Product" ADD CONSTRAINT "Product_currency_format" CHECK (currency ~ '^[A-Z]{3}$');
ALTER TABLE "Product" ADD CONSTRAINT "Product_publication_complete" CHECK (
  ("publishedRevisionId" IS NULL AND "publishedSlug" IS NULL AND "publishedAt" IS NULL) OR
  ("publishedRevisionId" IS NOT NULL AND "publishedSlug" IS NOT NULL AND "publishedAt" IS NOT NULL)
);
ALTER TABLE "Product" ADD CONSTRAINT "Product_state_profile" CHECK (state IN ('Draft', 'Internal Review', 'Approved', 'Published', 'Archived'));
ALTER TABLE "ProductRevision" ADD CONSTRAINT "ProductRevision_version_positive" CHECK (version > 0);
ALTER TABLE "ProductRevision" ADD CONSTRAINT "ProductRevision_state_profile" CHECK (state IN ('Draft', 'Internal Review', 'Approved', 'Published', 'Archived'));
CREATE FUNCTION reject_product_revision_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'ProductRevision is append-only';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER product_revision_append_only BEFORE UPDATE OR DELETE ON "ProductRevision"
FOR EACH ROW EXECUTE FUNCTION reject_product_revision_mutation();
CREATE FUNCTION reject_product_identity_mutation() RETURNS trigger AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.sku IS DISTINCT FROM OLD.sku OR NEW.storefront IS DISTINCT FROM OLD.storefront THEN
    RAISE EXCEPTION 'Product identity is immutable';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER product_identity_immutable BEFORE UPDATE ON "Product"
FOR EACH ROW EXECUTE FUNCTION reject_product_identity_mutation();
