ALTER TABLE "ProductCategory" ADD COLUMN "parentId" TEXT, ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX "ProductCategory_parentId_storefront_idx" ON "ProductCategory"("parentId","storefront");
ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_parentId_storefront_fkey" FOREIGN KEY ("parentId","storefront") REFERENCES "ProductCategory"("id","storefront") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_no_self_parent" CHECK ("parentId" IS NULL OR "parentId" <> "id");
CREATE TABLE "ProductCollection" (
 "id" TEXT PRIMARY KEY, "slug" TEXT NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL,
 "coverMediaId" TEXT, "createdById" TEXT NOT NULL, "state" TEXT NOT NULL DEFAULT 'Draft', "version" INTEGER NOT NULL DEFAULT 1,
 "publishedRevisionId" TEXT, "publishedSlug" TEXT, "publishedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "ProductCollection_slug_key" ON "ProductCollection"("slug");
CREATE UNIQUE INDEX "ProductCollection_publishedSlug_key" ON "ProductCollection"("publishedSlug");
ALTER TABLE "ProductCollection" ADD CONSTRAINT "ProductCollection_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductCollection" ADD CONSTRAINT "ProductCollection_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "ProductCollectionMember" (
 "collectionId" TEXT NOT NULL, "productId" TEXT NOT NULL, "position" INTEGER NOT NULL,
 CONSTRAINT "ProductCollectionMember_pkey" PRIMARY KEY ("collectionId","productId"),
 CONSTRAINT "ProductCollectionMember_position_nonnegative" CHECK ("position" >= 0)
);
CREATE UNIQUE INDEX "ProductCollectionMember_collectionId_position_key" ON "ProductCollectionMember"("collectionId","position");
CREATE INDEX "ProductCollectionMember_productId_idx" ON "ProductCollectionMember"("productId");
ALTER TABLE "ProductCollectionMember" ADD CONSTRAINT "ProductCollectionMember_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "ProductCollection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductCollectionMember" ADD CONSTRAINT "ProductCollectionMember_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "ProductCollectionRevision" (
 "id" TEXT PRIMARY KEY, "collectionId" TEXT NOT NULL, "version" INTEGER NOT NULL, "state" TEXT NOT NULL,
 "authorId" TEXT NOT NULL, "definition" JSONB NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "ProductCollectionRevision_collectionId_version_key" ON "ProductCollectionRevision"("collectionId","version");
CREATE UNIQUE INDEX "ProductCollectionRevision_collectionId_id_key" ON "ProductCollectionRevision"("collectionId","id");
ALTER TABLE "ProductCollectionRevision" ADD CONSTRAINT "ProductCollectionRevision_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "ProductCollection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductCollectionRevision" ADD CONSTRAINT "ProductCollectionRevision_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductCollection" ADD CONSTRAINT "ProductCollection_id_publishedRevisionId_fkey" FOREIGN KEY ("id","publishedRevisionId") REFERENCES "ProductCollectionRevision"("collectionId","id") ON DELETE RESTRICT ON UPDATE NO ACTION;
