import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../../src/lib/db';
import { createAuth } from '../../src/lib/auth/config';
import { assignPublic, hasEntitlement } from '../../src/modules/membership/infrastructure';
afterAll(() => db.$disconnect());
describe('persisted membership grants', () => {
  it('assigns Public once and revokes expired or canceled protected access', async () => {
    const registered = await createAuth(db).api.signUpEmail({ body: { name: 'عضو', email: `member-${crypto.randomUUID()}@example.test`, password: 'Local-user-password-123' } });
    const userId = registered.user.id;
    await assignPublic(db, userId);
    expect(await db.subscription.count({ where: { userId, planVersionId: 'public-v1' } })).toBe(1);
    expect(await db.userEntitlement.count({ where: { userId, entitlementCode: 'gallery.public' } })).toBe(1);
    expect(await hasEntitlement(userId, 'gallery.vip')).toBe(false);
    const subscription = await db.subscription.create({ data: { userId, planVersionId: 'vip-v1', status: 'ACTIVE', expiresAt: new Date(Date.now() + 60000) } });
    await db.userEntitlement.create({ data: { userId, subscriptionId: subscription.id, entitlementCode: 'gallery.vip' } });
    expect(await hasEntitlement(userId, 'gallery.vip')).toBe(true);
    await db.subscription.update({ where: { id: subscription.id }, data: { expiresAt: new Date(0) } });
    expect(await hasEntitlement(userId, 'gallery.vip')).toBe(false);
    await db.subscription.update({ where: { id: subscription.id }, data: { status: 'CANCELED', expiresAt: null } });
    expect(await hasEntitlement(userId, 'gallery.vip')).toBe(false);
  });
});
