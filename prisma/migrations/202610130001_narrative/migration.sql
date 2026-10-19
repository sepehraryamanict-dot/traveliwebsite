CREATE TYPE "NarrativeKind" AS ENUM ('JOURNEY','EXPERIENCE');
CREATE TABLE "Narrative" (
 "id" TEXT PRIMARY KEY, "kind" "NarrativeKind" NOT NULL, "locale" TEXT NOT NULL DEFAULT 'fa', "slug" TEXT NOT NULL,
 "definition" JSONB NOT NULL, "state" TEXT NOT NULL DEFAULT 'Draft', "version" INTEGER NOT NULL DEFAULT 1,
 "createdById" TEXT NOT NULL, "publishedRevisionId" TEXT, "publishedSlug" TEXT, "publishedAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "NarrativeRevision" (
 "id" TEXT PRIMARY KEY, "narrativeId" TEXT NOT NULL, "version" INTEGER NOT NULL, "state" TEXT NOT NULL,
 "definition" JSONB NOT NULL, "authorId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Narrative_kind_slug_key" ON "Narrative"("kind","slug");
CREATE UNIQUE INDEX "Narrative_kind_publishedSlug_key" ON "Narrative"("kind","publishedSlug");
CREATE UNIQUE INDEX "NarrativeRevision_narrativeId_version_key" ON "NarrativeRevision"("narrativeId","version");
CREATE UNIQUE INDEX "NarrativeRevision_narrativeId_id_key" ON "NarrativeRevision"("narrativeId","id");
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_createdById_fkey" FOREIGN KEY("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NarrativeRevision" ADD CONSTRAINT "NarrativeRevision_narrativeId_fkey" FOREIGN KEY("narrativeId") REFERENCES "Narrative"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NarrativeRevision" ADD CONSTRAINT "NarrativeRevision_authorId_fkey" FOREIGN KEY("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_id_publishedRevisionId_fkey" FOREIGN KEY("id","publishedRevisionId") REFERENCES "NarrativeRevision"("narrativeId","id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_locale" CHECK(locale='fa');
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_version" CHECK(version>0);
ALTER TABLE "NarrativeRevision" ADD CONSTRAINT "NarrativeRevision_version" CHECK(version>0);
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_state" CHECK(state IN ('Draft','Internal Review','Media Review','SEO Review','Published','Archived'));
ALTER TABLE "NarrativeRevision" ADD CONSTRAINT "NarrativeRevision_state" CHECK(state IN ('Draft','Internal Review','Media Review','SEO Review','Published','Archived'));
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_definition_identity" CHECK((jsonb_typeof(definition)='object' AND definition->>'kind'=kind::text AND definition->>'locale'=locale AND definition->>'slug'=slug) IS TRUE);
ALTER TABLE "Narrative" ADD CONSTRAINT "Narrative_publication_complete" CHECK(
 ("publishedRevisionId" IS NULL AND "publishedSlug" IS NULL AND "publishedAt" IS NULL) OR
 ("publishedRevisionId" IS NOT NULL AND "publishedSlug" IS NOT NULL AND "publishedAt" IS NOT NULL));
CREATE FUNCTION reject_narrative_revision_mutation() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'NarrativeRevision is append-only'; END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER narrative_revision_append_only BEFORE UPDATE OR DELETE ON "NarrativeRevision" FOR EACH ROW EXECUTE FUNCTION reject_narrative_revision_mutation();
CREATE FUNCTION reject_narrative_identity_mutation() RETURNS trigger AS $$
BEGIN
 IF NEW.id IS DISTINCT FROM OLD.id OR NEW.kind IS DISTINCT FROM OLD.kind OR NEW.locale IS DISTINCT FROM OLD.locale OR NEW."createdById" IS DISTINCT FROM OLD."createdById" THEN RAISE EXCEPTION 'Narrative identity is immutable'; END IF;
 RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER narrative_identity_immutable BEFORE UPDATE ON "Narrative" FOR EACH ROW EXECUTE FUNCTION reject_narrative_identity_mutation();
