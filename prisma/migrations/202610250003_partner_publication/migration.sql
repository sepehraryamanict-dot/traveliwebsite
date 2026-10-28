-- Additive typed supplier publication, with no attribution/backfill of historical receipts.
BEGIN;
CREATE UNIQUE INDEX "ContentRevision_contentId_id_key" ON "ContentRevision"("contentId",id);
CREATE TABLE "PartnerListing" (
 id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('PRODUCT','TOUR','STAY')),
 "productId" TEXT UNIQUE REFERENCES "Product"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "contentId" TEXT UNIQUE REFERENCES "Content"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "accommodationId" TEXT UNIQUE REFERENCES "Accommodation"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 2147483646),state TEXT NOT NULL DEFAULT 'DRAFT' CHECK(state IN ('DRAFT','APPROVED','PUBLISHED','SUSPENDED')),
 "currentRevisionId" TEXT,"approvedRevisionId" TEXT,"publishedRevisionId" TEXT,"publishedAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK((kind='PRODUCT' AND "productId" IS NOT NULL AND "contentId" IS NULL AND "accommodationId" IS NULL) OR (kind='TOUR' AND "productId" IS NULL AND "contentId" IS NOT NULL AND "accommodationId" IS NULL) OR (kind='STAY' AND "productId" IS NULL AND "contentId" IS NULL AND "accommodationId" IS NOT NULL))
);
CREATE TABLE "PartnerListingRevision" (
 id TEXT PRIMARY KEY,"listingId" TEXT NOT NULL REFERENCES "PartnerListing"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 2147483646),"partnerId" TEXT NOT NULL REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "profileRevisionId" TEXT NOT NULL,channel TEXT NOT NULL CHECK(channel IN ('JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP','TOURS','STAYS')),
 "sourceProductRevisionId" TEXT REFERENCES "ProductRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "sourceContentRevisionId" TEXT REFERENCES "ContentRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "sourceAccommodationRevisionId" TEXT REFERENCES "AccommodationRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "productRevisionId" TEXT REFERENCES "ProductRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "contentRevisionId" TEXT REFERENCES "ContentRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "accommodationRevisionId" TEXT REFERENCES "AccommodationRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "publicSnapshot" JSONB NOT NULL CHECK(jsonb_typeof("publicSnapshot")='object'),
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("partnerId","profileRevisionId") REFERENCES "PartnerProfileRevision"("partnerId",id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 UNIQUE("listingId",id),UNIQUE("listingId",version),
 CHECK(("productRevisionId" IS NOT NULL AND "sourceProductRevisionId" IS NOT NULL AND "contentRevisionId" IS NULL AND "sourceContentRevisionId" IS NULL AND "accommodationRevisionId" IS NULL AND "sourceAccommodationRevisionId" IS NULL) OR ("contentRevisionId" IS NOT NULL AND "sourceContentRevisionId" IS NOT NULL AND "productRevisionId" IS NULL AND "sourceProductRevisionId" IS NULL AND "accommodationRevisionId" IS NULL AND "sourceAccommodationRevisionId" IS NULL) OR ("accommodationRevisionId" IS NOT NULL AND "sourceAccommodationRevisionId" IS NOT NULL AND "productRevisionId" IS NULL AND "sourceProductRevisionId" IS NULL AND "contentRevisionId" IS NULL AND "sourceContentRevisionId" IS NULL))
);
ALTER TABLE "PartnerListing" ADD FOREIGN KEY(id,"currentRevisionId") REFERENCES "PartnerListingRevision"("listingId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "PartnerListing" ADD FOREIGN KEY(id,"approvedRevisionId") REFERENCES "PartnerListingRevision"("listingId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "PartnerListing" ADD FOREIGN KEY(id,"publishedRevisionId") REFERENCES "PartnerListingRevision"("listingId",id) ON DELETE RESTRICT ON UPDATE NO ACTION;
CREATE TABLE "PartnerListingApproval" (
 "revisionId" TEXT PRIMARY KEY,"listingId" TEXT NOT NULL,
 "actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 2000),"expiresAt" TIMESTAMP(3),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("listingId","revisionId") REFERENCES "PartnerListingRevision"("listingId",id) ON DELETE RESTRICT ON UPDATE NO ACTION
);
CREATE UNIQUE INDEX "PartnerListingApproval_listingId_revisionId_key" ON "PartnerListingApproval"("listingId","revisionId");
CREATE TABLE "PartnerPublicationCommand" (
 id TEXT PRIMARY KEY,"actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "requestKey" TEXT NOT NULL CHECK(length("requestKey") BETWEEN 8 AND 120),"payloadHash" TEXT NOT NULL CHECK("payloadHash" ~ '^[a-f0-9]{64}$'),
 "partnerId" TEXT REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "listingId" TEXT REFERENCES "PartnerListing"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 result JSONB NOT NULL CHECK(jsonb_typeof(result)='object'),"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("actorId","requestKey"),CHECK(("partnerId" IS NOT NULL)::int+("listingId" IS NOT NULL)::int=1)
);
CREATE INDEX "PartnerListing_state_publishedAt_id_idx" ON "PartnerListing"(state,"publishedAt",id);
CREATE INDEX "PartnerListingRevision_partnerId_channel_listingId_idx" ON "PartnerListingRevision"("partnerId",channel,"listingId");
CREATE INDEX "PartnerListingRevision_profileRevisionId_idx" ON "PartnerListingRevision"("profileRevisionId");
CREATE INDEX "PartnerListingRevision_actorId_idx" ON "PartnerListingRevision"("actorId");
CREATE INDEX "PartnerListingRevision_productRevisionId_idx" ON "PartnerListingRevision"("productRevisionId");
CREATE INDEX "PartnerListingRevision_contentRevisionId_idx" ON "PartnerListingRevision"("contentRevisionId");
CREATE INDEX "PartnerListingRevision_accommodationRevisionId_idx" ON "PartnerListingRevision"("accommodationRevisionId");
CREATE INDEX "PartnerListingRevision_sourceProductRevisionId_idx" ON "PartnerListingRevision"("sourceProductRevisionId");
CREATE INDEX "PartnerListingRevision_sourceContentRevisionId_idx" ON "PartnerListingRevision"("sourceContentRevisionId");
CREATE INDEX "PartnerListingRevision_sourceAccommodationRevisionId_idx" ON "PartnerListingRevision"("sourceAccommodationRevisionId");
CREATE INDEX "PartnerListingApproval_listingId_idx" ON "PartnerListingApproval"("listingId");
CREATE INDEX "PartnerListingApproval_actorId_idx" ON "PartnerListingApproval"("actorId");
CREATE INDEX "PartnerPublicationCommand_partnerId_idx" ON "PartnerPublicationCommand"("partnerId");
CREATE INDEX "PartnerPublicationCommand_listingId_idx" ON "PartnerPublicationCommand"("listingId");
CREATE TABLE "PartnerPublicationEvent" (
 id TEXT PRIMARY KEY,"actorId" TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "partnerId" TEXT REFERENCES "PartnerProfile"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "listingId" TEXT REFERENCES "PartnerListing"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "profileRevisionId" TEXT REFERENCES "PartnerProfileRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 "listingRevisionId" TEXT REFERENCES "PartnerListingRevision"(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 action TEXT NOT NULL CHECK(action IN ('PROFILE_PUBLISH','PREPARE','APPROVE','PUBLISH','REVOKE','SUSPEND')),
 version INTEGER NOT NULL CHECK(version BETWEEN 1 AND 2147483646),reason TEXT CHECK(reason IS NULL OR length(reason) BETWEEN 1 AND 2000),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(("partnerId" IS NOT NULL)::int+("listingId" IS NOT NULL)::int=1),UNIQUE("partnerId",version),UNIQUE("listingId",version),
 FOREIGN KEY("partnerId","profileRevisionId") REFERENCES "PartnerProfileRevision"("partnerId",id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 FOREIGN KEY("listingId","listingRevisionId") REFERENCES "PartnerListingRevision"("listingId",id) ON DELETE RESTRICT ON UPDATE NO ACTION,
 CHECK(("partnerId" IS NOT NULL AND "listingRevisionId" IS NULL AND action IN ('PROFILE_PUBLISH','SUSPEND')) OR ("listingId" IS NOT NULL AND "listingRevisionId" IS NOT NULL AND "profileRevisionId" IS NULL AND action IN ('PREPARE','APPROVE','PUBLISH','REVOKE')))
);
CREATE INDEX "PartnerPublicationEvent_actorId_idx" ON "PartnerPublicationEvent"("actorId");
CREATE INDEX "PartnerPublicationEvent_profileRevisionId_idx" ON "PartnerPublicationEvent"("profileRevisionId");
CREATE INDEX "PartnerPublicationEvent_listingRevisionId_idx" ON "PartnerPublicationEvent"("listingRevisionId");
CREATE FUNCTION partner_publication_reason_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE owner_id TEXT;permitted BOOLEAN:=false;
BEGIN
 IF TG_OP='UPDATE' AND (to_jsonb(NEW)-'reason')=(to_jsonb(OLD)-'reason') THEN
  IF TG_TABLE_NAME='PartnerListingApproval' THEN
   SELECT p."ownerId" INTO owner_id FROM "PartnerListingRevision" r JOIN "PartnerProfile" p ON p.id=r."partnerId" WHERE r.id=OLD."revisionId";
   permitted:=NEW.reason='[redacted]';
  ELSE
   SELECT p."ownerId" INTO owner_id FROM "PartnerProfile" p WHERE p.id=COALESCE(OLD."partnerId",(SELECT "partnerId" FROM "PartnerListingRevision" WHERE id=OLD."listingRevisionId"));
   permitted:=NEW.reason IS NULL;
  END IF;
  IF permitted AND EXISTS(SELECT 1 FROM users u JOIN "DataRequest" d ON d."userId"=u.id WHERE u.id=owner_id AND u."deletedAt" IS NOT NULL AND d.kind='DELETE' AND d.status='PENDING') THEN RETURN NEW; END IF;
 END IF;
 RAISE EXCEPTION 'Partner publication history is append-only';
END; $$;
CREATE TRIGGER partner_publication_event_immutable BEFORE UPDATE OR DELETE ON "PartnerPublicationEvent" FOR EACH ROW EXECUTE FUNCTION partner_publication_reason_guard();
CREATE TRIGGER partner_listing_revision_immutable BEFORE UPDATE OR DELETE ON "PartnerListingRevision" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE TRIGGER partner_listing_approval_immutable BEFORE UPDATE OR DELETE ON "PartnerListingApproval" FOR EACH ROW EXECUTE FUNCTION partner_publication_reason_guard();
CREATE TRIGGER partner_publication_command_immutable BEFORE UPDATE OR DELETE ON "PartnerPublicationCommand" FOR EACH ROW EXECUTE FUNCTION partner_history_immutable();
CREATE FUNCTION partner_listing_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF ROW(NEW.kind,NEW."productId",NEW."contentId",NEW."accommodationId") IS DISTINCT FROM ROW(OLD.kind,OLD."productId",OLD."contentId",OLD."accommodationId") THEN RAISE EXCEPTION 'Immutable listing target'; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER partner_listing_identity BEFORE UPDATE ON "PartnerListing" FOR EACH ROW EXECUTE FUNCTION partner_listing_identity();
CREATE FUNCTION partner_listing_revision_target() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE matched BOOLEAN:=false;
BEGIN
 SELECT CASE l.kind
 WHEN 'PRODUCT' THEN EXISTS(SELECT 1 FROM "ProductRevision" r JOIN "ProductRevision" s ON s.id=NEW."sourceProductRevisionId" WHERE r.id=NEW."productRevisionId" AND r."productId"=l."productId" AND s."productId"=l."productId" AND r.state='Published')
 WHEN 'STAY' THEN EXISTS(SELECT 1 FROM "AccommodationRevision" r JOIN "AccommodationRevision" s ON s.id=NEW."sourceAccommodationRevisionId" WHERE r.id=NEW."accommodationRevisionId" AND r."accommodationId"=l."accommodationId" AND s."accommodationId"=l."accommodationId" AND r.state='Published')
 WHEN 'TOUR' THEN EXISTS(SELECT 1 FROM "ContentRevision" r JOIN "ContentRevision" s ON s.id=NEW."sourceContentRevisionId" JOIN "Content" c ON c.id=r."contentId" WHERE r.id=NEW."contentRevisionId" AND c.id=l."contentId" AND c.kind='tours' AND c.locale='fa' AND s."contentId"=c.id AND r.state='Published')
 ELSE false END INTO matched FROM "PartnerListing" l WHERE l.id=NEW."listingId";
 IF matched IS DISTINCT FROM true THEN RAISE EXCEPTION 'Invalid typed partner target'; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER partner_listing_revision_target BEFORE INSERT ON "PartnerListingRevision" FOR EACH ROW EXECUTE FUNCTION partner_listing_revision_target();

-- Live view owns eligibility for the partner-facing public readers. No TTL-only revocation.
CREATE VIEW "PartnerLiveSupply" AS
 SELECT l.id AS "listingId",r.id AS "listingRevisionId",r."partnerId",r."profileRevisionId",r.channel,l.kind,l."productId",l."contentId",l."accommodationId",r."productRevisionId",r."contentRevisionId",r."accommodationRevisionId",r."publicSnapshot",a."expiresAt",l."publishedAt"
 FROM "PartnerListing" l JOIN "PartnerListingRevision" r ON r.id=l."publishedRevisionId" AND r."listingId"=l.id
 JOIN "PartnerListingApproval" a ON a."revisionId"=r.id AND a."listingId"=l.id
 JOIN users approver ON approver.id=a."actorId" AND approver."deletedAt" IS NULL
 JOIN "PartnerProfile" p ON p.id=r."partnerId" AND p.state='PUBLISHED' AND p."publishedRevisionId" IS NOT NULL
 JOIN users owner ON owner.id=p."ownerId" AND owner."deletedAt" IS NULL
 LEFT JOIN "Product" product ON product.id=l."productId"
 LEFT JOIN "Accommodation" stay ON stay.id=l."accommodationId"
 LEFT JOIN "ContentRevision" tour_revision ON tour_revision.id=r."contentRevisionId"
 LEFT JOIN "Content" tour ON tour.id=l."contentId"
 WHERE l.state<>'SUSPENDED' AND (
 (l.kind='PRODUCT' AND product."publishedRevisionId"=r."productRevisionId" AND product."publishedAt" IS NOT NULL AND product."publishedSlug" IS NOT NULL) OR
 (l.kind='STAY' AND stay."publishedRevisionId"=r."accommodationRevisionId" AND stay."publishedAt" IS NOT NULL AND stay."publishedSlug" IS NOT NULL) OR
 (l.kind='TOUR' AND tour.kind='tours' AND tour.locale='fa' AND tour."publishedRevision"=tour_revision.version AND tour."publishedAt" IS NOT NULL AND tour."publishedTitle"=tour_revision.title AND tour."publishedBody"=tour_revision.body AND tour."publishedTour" IS NOT DISTINCT FROM tour_revision."tourDefinition"));

-- A generic publisher produces another revision. It cannot replace the exact approved candidate.
CREATE FUNCTION partner_target_publication_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE managed BOOLEAN; permitted BOOLEAN;
BEGIN
 IF TG_TABLE_NAME='Product' THEN
  SELECT EXISTS(SELECT 1 FROM "PartnerListing" WHERE "productId"=NEW.id) INTO managed;
  IF NEW."publishedRevisionId" IS NULL OR NEW."publishedRevisionId" IS NOT DISTINCT FROM OLD."publishedRevisionId" THEN RETURN NEW; END IF;
  SELECT EXISTS(SELECT 1 FROM "PartnerListing" l JOIN "PartnerListingRevision" r ON r.id=l."publishedRevisionId" WHERE l."productId"=NEW.id AND r."productRevisionId"=NEW."publishedRevisionId" AND l.state<>'SUSPENDED' AND EXISTS(SELECT 1 FROM "PartnerListingApproval" a JOIN users u ON u.id=a."actorId" WHERE a."revisionId"=r.id AND u."deletedAt" IS NULL AND (a."expiresAt" IS NULL OR a."expiresAt">CURRENT_TIMESTAMP)) AND EXISTS(SELECT 1 FROM "PartnerProfile" p JOIN users u ON u.id=p."ownerId" WHERE p.id=r."partnerId" AND p.state='PUBLISHED' AND p."publishedRevisionId" IS NOT NULL AND u."deletedAt" IS NULL)) INTO permitted;
 ELSIF TG_TABLE_NAME='Accommodation' THEN
  SELECT EXISTS(SELECT 1 FROM "PartnerListing" WHERE "accommodationId"=NEW.id) INTO managed;
  IF NEW."publishedRevisionId" IS NULL OR NEW."publishedRevisionId" IS NOT DISTINCT FROM OLD."publishedRevisionId" THEN RETURN NEW; END IF;
  SELECT EXISTS(SELECT 1 FROM "PartnerListing" l JOIN "PartnerListingRevision" r ON r.id=l."publishedRevisionId" WHERE l."accommodationId"=NEW.id AND r."accommodationRevisionId"=NEW."publishedRevisionId" AND l.state<>'SUSPENDED' AND EXISTS(SELECT 1 FROM "PartnerListingApproval" a JOIN users u ON u.id=a."actorId" WHERE a."revisionId"=r.id AND u."deletedAt" IS NULL AND (a."expiresAt" IS NULL OR a."expiresAt">CURRENT_TIMESTAMP)) AND EXISTS(SELECT 1 FROM "PartnerProfile" p JOIN users u ON u.id=p."ownerId" WHERE p.id=r."partnerId" AND p.state='PUBLISHED' AND p."publishedRevisionId" IS NOT NULL AND u."deletedAt" IS NULL)) INTO permitted;
 ELSE
  SELECT EXISTS(SELECT 1 FROM "PartnerListing" WHERE "contentId"=NEW.id) INTO managed;
  IF managed AND ROW(NEW.kind,NEW.locale,NEW.slug) IS DISTINCT FROM ROW(OLD.kind,OLD.locale,OLD.slug) THEN RAISE EXCEPTION 'Immutable managed tour identity'; END IF;
  IF NEW."publishedRevision" IS NULL OR ROW(NEW."publishedRevision",NEW."publishedTitle",NEW."publishedBody",NEW."publishedTour") IS NOT DISTINCT FROM ROW(OLD."publishedRevision",OLD."publishedTitle",OLD."publishedBody",OLD."publishedTour") THEN RETURN NEW; END IF;
  SELECT EXISTS(SELECT 1 FROM "PartnerListing" l JOIN "PartnerListingRevision" r ON r.id=l."publishedRevisionId" JOIN "ContentRevision" c ON c.id=r."contentRevisionId" WHERE l."contentId"=NEW.id AND c.version=NEW."publishedRevision" AND c.title=NEW."publishedTitle" AND c.body=NEW."publishedBody" AND c."tourDefinition" IS NOT DISTINCT FROM NEW."publishedTour" AND l.state<>'SUSPENDED' AND EXISTS(SELECT 1 FROM "PartnerListingApproval" a JOIN users u ON u.id=a."actorId" WHERE a."revisionId"=r.id AND u."deletedAt" IS NULL AND (a."expiresAt" IS NULL OR a."expiresAt">CURRENT_TIMESTAMP)) AND EXISTS(SELECT 1 FROM "PartnerProfile" p JOIN users u ON u.id=p."ownerId" WHERE p.id=r."partnerId" AND p.state='PUBLISHED' AND p."publishedRevisionId" IS NOT NULL AND u."deletedAt" IS NULL)) INTO permitted;
 END IF;
 IF managed AND NOT permitted THEN RAISE EXCEPTION 'PARTNER_APPROVAL_REQUIRED'; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER partner_product_publish BEFORE UPDATE ON "Product" FOR EACH ROW EXECUTE FUNCTION partner_target_publication_guard();
CREATE TRIGGER partner_stay_publish BEFORE UPDATE ON "Accommodation" FOR EACH ROW EXECUTE FUNCTION partner_target_publication_guard();
CREATE TRIGGER partner_tour_publish BEFORE UPDATE ON "Content" FOR EACH ROW EXECUTE FUNCTION partner_target_publication_guard();
CREATE FUNCTION partner_target_revision_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE linked BOOLEAN;
BEGIN
 IF TG_TABLE_NAME='ProductRevision' THEN SELECT EXISTS(SELECT 1 FROM "PartnerListingRevision" WHERE "productRevisionId"=OLD.id OR "sourceProductRevisionId"=OLD.id) INTO linked;
 ELSIF TG_TABLE_NAME='AccommodationRevision' THEN SELECT EXISTS(SELECT 1 FROM "PartnerListingRevision" WHERE "accommodationRevisionId"=OLD.id OR "sourceAccommodationRevisionId"=OLD.id) INTO linked;
 ELSE SELECT EXISTS(SELECT 1 FROM "PartnerListingRevision" WHERE "contentRevisionId"=OLD.id OR "sourceContentRevisionId"=OLD.id) INTO linked; END IF;
 IF linked THEN RAISE EXCEPTION 'Partner target revision is immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER partner_product_revision_guard BEFORE UPDATE OR DELETE ON "ProductRevision" FOR EACH ROW EXECUTE FUNCTION partner_target_revision_immutable();
CREATE TRIGGER partner_stay_revision_guard BEFORE UPDATE OR DELETE ON "AccommodationRevision" FOR EACH ROW EXECUTE FUNCTION partner_target_revision_immutable();
CREATE TRIGGER partner_tour_revision_guard BEFORE UPDATE OR DELETE ON "ContentRevision" FOR EACH ROW EXECUTE FUNCTION partner_target_revision_immutable();
COMMIT;
