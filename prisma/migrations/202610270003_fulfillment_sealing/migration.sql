BEGIN;
ALTER TABLE "Fulfillment" ADD COLUMN "createdXid" BIGINT NOT NULL DEFAULT txid_current();
CREATE FUNCTION protected_fulfillment_line_seal() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE created BIGINT;
BEGIN
 SELECT "createdXid" INTO created FROM "Fulfillment" WHERE id=NEW."fulfillmentId" FOR UPDATE;
 IF created IS DISTINCT FROM txid_current() THEN RAISE EXCEPTION 'FULFILLMENT_SEALED'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protected_fulfillment_line_seal BEFORE INSERT ON "FulfillmentLine" FOR EACH ROW EXECUTE FUNCTION protected_fulfillment_line_seal();
CREATE FUNCTION protected_fulfillment_nonempty() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM "FulfillmentLine" WHERE "fulfillmentId"=NEW.id) THEN RAISE EXCEPTION 'EMPTY_FULFILLMENT'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER protected_fulfillment_nonempty AFTER INSERT ON "Fulfillment" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_fulfillment_nonempty();
COMMIT;
