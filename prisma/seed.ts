import { db } from '../src/lib/db';
import {rebuildPublicSearch,searchSchemaAvailable} from '../src/modules/search/infrastructure/search-projection';
import { createAuth } from '../src/lib/auth/config';
import { seedMembership } from '../src/modules/membership/seed';
import { seedContent } from '../src/modules/content/infrastructure/seed';
import { seedProducts } from '../src/modules/products/infrastructure/seed';
import {seedDestinationPreview} from '../src/modules/destinations/infrastructure/seed';
async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Seed is disabled in production');
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ characters)');
  await seedMembership(db);
  await db.retentionPolicy.upsert({ where: { scope: 'export' }, create: { scope: 'export', version: 'development-v1', days: 7 }, update: {} });
  let user = await db.user.findUnique({ where: { email } });
  if (!user) {
    const result = await createAuth(db).api.signUpEmail({ body: { name: 'مدیر TRAVELI', email, password } });
    user = await db.user.findUniqueOrThrow({ where: { id: result.user.id } });
  }
  await db.roleAssignment.upsert({ where: { userId_role: { userId: user.id, role: 'Admin' } }, create: { userId: user.id, role: 'Admin' }, update: {} });
  await db.auditEvent.create({ data: { actorId: user.id, action: 'identity.admin.seeded', resourceId: user.id } });
  await seedContent(db, user.id);
  await seedProducts(db, user.id);
  if(process.env.TRAVELI_DESTINATION_PREVIEW==='1')await seedDestinationPreview(db);
  if(await searchSchemaAvailable(db))await rebuildPublicSearch(db);
}
seed().finally(() => db.$disconnect());
