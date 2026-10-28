-- Add a public-only epoch, with no cache of private or purchase data.
BEGIN;
ALTER TABLE "PublicReadVersion" DROP CONSTRAINT "PublicReadVersion_source_check";
ALTER TABLE "PublicReadVersion" ADD CONSTRAINT "PublicReadVersion_source_check"
 CHECK (source IN ('taxonomy:fa:JEWELI','taxonomy:fa:TRAVEL_SHOP','taxonomy:fa:SOUVENIR_SHOP','destination-menu:fa','contact:fa','partners:fa'));
INSERT INTO "PublicReadVersion" (source,version) VALUES ('partners:fa',0);
COMMIT;
