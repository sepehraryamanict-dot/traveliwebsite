-- RRR-DEC-012: narrow text-only exception during an owner's account deletion.
-- Deployment changes a function only. It does not redact or backfill any rows.
BEGIN;
CREATE OR REPLACE FUNCTION reject_rating_revision_mutation() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.body IS NOT NULL AND NEW.body IS NULL
      AND (to_jsonb(NEW) - 'body') = (to_jsonb(OLD) - 'body')
      AND EXISTS (
        SELECT 1 FROM "ProductRating" r
        JOIN users u ON u.id = r."userId"
        JOIN "DataRequest" d ON d."userId" = u.id
        WHERE r.id = OLD."ratingId" AND u."deletedAt" IS NOT NULL
          AND d.kind = 'DELETE' AND d.status = 'PENDING'
      ) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'ProductRatingRevision is append-only';
END;
$$ LANGUAGE plpgsql;
COMMIT;
