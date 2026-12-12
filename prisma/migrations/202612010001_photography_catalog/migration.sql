-- AlterTable
ALTER TABLE "GalleryItem" ADD COLUMN     "alt" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "blurredMediaId" TEXT,
ADD COLUMN     "camera" TEXT,
ADD COLUMN     "captureDate" TIMESTAMP(3),
ADD COLUMN     "catalogStatus" TEXT NOT NULL DEFAULT 'LEGACY',
ADD COLUMN     "catalogVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "featuredOrder" INTEGER,
ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "lens" TEXT,
ADD COLUMN     "lowResMediaId" TEXT,
ADD COLUMN     "previewMediaId" TEXT,
ADD COLUMN     "publishedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "PhotoCategory" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "translations" JSONB NOT NULL DEFAULT '{}',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PhotoCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhotoTag" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "PhotoTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhotoTagAssignment" (
    "galleryItemId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "PhotoTagAssignment_pkey" PRIMARY KEY ("galleryItemId","tagId")
);

-- CreateTable
CREATE TABLE "PhotoDestination" (
    "id" TEXT NOT NULL,
    "galleryItemId" TEXT NOT NULL,
    "destinationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "PhotoDestination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhotoNarrative" (
    "galleryItemId" TEXT NOT NULL,
    "narrativeId" TEXT NOT NULL,

    CONSTRAINT "PhotoNarrative_pkey" PRIMARY KEY ("galleryItemId","narrativeId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PhotoCategory_code_key" ON "PhotoCategory"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PhotoCategory_slug_key" ON "PhotoCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "PhotoTag_slug_key" ON "PhotoTag"("slug");

-- CreateIndex
CREATE INDEX "PhotoDestination_destinationId_role_idx" ON "PhotoDestination"("destinationId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "PhotoDestination_galleryItemId_destinationId_key" ON "PhotoDestination"("galleryItemId", "destinationId");

-- CreateIndex
CREATE INDEX "GalleryItem_catalogStatus_publishedAt_id_idx" ON "GalleryItem"("catalogStatus", "publishedAt", "id");

-- CreateIndex
CREATE INDEX "GalleryItem_categoryId_catalogStatus_idx" ON "GalleryItem"("categoryId", "catalogStatus");

-- AddForeignKey
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "PhotoCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_previewMediaId_fkey" FOREIGN KEY ("previewMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_blurredMediaId_fkey" FOREIGN KEY ("blurredMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_lowResMediaId_fkey" FOREIGN KEY ("lowResMediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoTagAssignment" ADD CONSTRAINT "PhotoTagAssignment_galleryItemId_fkey" FOREIGN KEY ("galleryItemId") REFERENCES "GalleryItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoTagAssignment" ADD CONSTRAINT "PhotoTagAssignment_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "PhotoTag"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoDestination" ADD CONSTRAINT "PhotoDestination_galleryItemId_fkey" FOREIGN KEY ("galleryItemId") REFERENCES "GalleryItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoDestination" ADD CONSTRAINT "PhotoDestination_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoNarrative" ADD CONSTRAINT "PhotoNarrative_galleryItemId_fkey" FOREIGN KEY ("galleryItemId") REFERENCES "GalleryItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoNarrative" ADD CONSTRAINT "PhotoNarrative_narrativeId_fkey" FOREIGN KEY ("narrativeId") REFERENCES "Narrative"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- A photograph cannot have two primary destinations or duplicate a primary as related.
CREATE UNIQUE INDEX "PhotoDestination_one_primary_idx" ON "PhotoDestination"("galleryItemId") WHERE "role" = 'PRIMARY';
ALTER TABLE "PhotoDestination" ADD CONSTRAINT "PhotoDestination_role_check" CHECK ("role" IN ('PRIMARY','RELATED'));
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_catalogStatus_check" CHECK ("catalogStatus" IN ('LEGACY','Draft','Review','Published','Unpublished','Archived'));
ALTER TABLE "GalleryItem" ADD CONSTRAINT "GalleryItem_preview_not_original_check" CHECK (("previewMediaId" IS NULL OR "previewMediaId" <> "mediaId") AND ("blurredMediaId" IS NULL OR "blurredMediaId" <> "mediaId") AND ("lowResMediaId" IS NULL OR "lowResMediaId" <> "mediaId"));

-- Editable initial working taxonomy; no photographs are published or assigned automatically.
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-nature','CAT-nature','nature','طبیعت و مناظر',0,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-wildlife','CAT-wildlife','wildlife','حیات وحش',1,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-adventure','CAT-adventure','adventure','ماجراجویی و اکتشاف',2,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-camping','CAT-camping','camping','کمپینگ و زندگی در طبیعت',3,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-mountaineering','CAT-mountaineering','mountaineering','کوهنوردی و صعود',4,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-desert','CAT-desert','desert','کویر و بیابان',5,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-coast','CAT-coast','coast','دریا، ساحل و جزایر',6,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-waterscapes','CAT-waterscapes','waterscapes','آب و چشم‌اندازهای آبی',7,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-villages','CAT-villages','villages','روستاگردی و زندگی بومی',8,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-cities','CAT-cities','cities','شهرگردی و معماری شهری',9,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-heritage','CAT-heritage','heritage','تاریخ و میراث فرهنگی',10,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-museums','CAT-museums','museums','موزه و هنر',11,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-culture','CAT-culture','culture','فرهنگ، آیین و مردم',12,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-stays','CAT-stays','stays','هتل و اقامتگاه‌گردی',13,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-fashion','CAT-fashion','fashion','مدلینگ و فشن',14,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-sports','CAT-sports','sports','ورزش و فعالیت‌های ماجراجویانه',15,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-food','CAT-food','food','غذا و خوراک محلی',16,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-creative','CAT-creative','creative','عکاسی هنری و خلاقانه',17,CURRENT_TIMESTAMP);
INSERT INTO "PhotoCategory" ("id","code","slug","name","sortOrder","updatedAt") VALUES ('photo-category-lifestyle','CAT-lifestyle','lifestyle','لایف‌استایل (زندگی شخصی الی)',18,CURRENT_TIMESTAMP);
