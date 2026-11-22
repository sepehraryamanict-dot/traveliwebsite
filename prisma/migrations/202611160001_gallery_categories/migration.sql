ALTER TABLE "GalleryItem" ADD COLUMN "categorySlug" TEXT;

CREATE INDEX "GalleryItem_categorySlug_idx" ON "GalleryItem"("categorySlug");