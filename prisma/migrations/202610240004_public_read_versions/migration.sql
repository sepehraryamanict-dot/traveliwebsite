-- Cross-process invalidation epochs for a closed set of public-only readers.
CREATE TABLE "PublicReadVersion" (
 source TEXT PRIMARY KEY CHECK (source IN ('taxonomy:fa:JEWELI','taxonomy:fa:TRAVEL_SHOP','taxonomy:fa:SOUVENIR_SHOP','destination-menu:fa','contact:fa')),
 version BIGINT NOT NULL DEFAULT 0 CHECK (version>=0)
);
