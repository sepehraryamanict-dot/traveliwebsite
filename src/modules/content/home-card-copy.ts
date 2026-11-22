import { db } from '../../lib/db';
import type { HomeCardCopy } from '../../components/home/home-card-defaults';

export function loadHomeCardCopy() {
  return db.$queryRaw<HomeCardCopy[]>`SELECT "id", "title", "subtitle" FROM "HomeCardCopy"`;
}

export async function saveHomeCardCopy({ id, title, subtitle }: HomeCardCopy) {
  await db.$executeRaw`
    INSERT INTO "HomeCardCopy" ("id", "title", "subtitle") VALUES (${id}, ${title}, ${subtitle})
    ON CONFLICT ("id") DO UPDATE SET "title" = EXCLUDED."title", "subtitle" = EXCLUDED."subtitle"
  `;
}
