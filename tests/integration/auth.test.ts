import { afterAll, describe, expect, it } from 'vitest';
import { createAuth } from '../../src/lib/auth/config';
import { db } from '../../src/lib/db';
afterAll(() => db.$disconnect());
describe('Better Auth identity persistence', () => {
  it('creates the configured admin through the actual seed workflow', async () => {
    const user = await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' }, include: { roles: true } });
    expect(user.roles.map(item => item.role).sort()).toEqual(['Admin', 'Member']);
    expect(await db.auditEvent.count({ where: { actorId: user.id, action: 'identity.admin.seeded' } })).toBe(1);
  });
  it('registers, records an audit and verifies credentials without exposing passwords', async () => {
    const auth = createAuth(db);
    const email = `identity-${crypto.randomUUID()}@example.test`;
    const registered = await auth.api.signUpEmail({ body: { name: 'مسافر', email, password: 'Strong-local-password-123' } });
    expect(registered.user.email).toBe(email);
    expect(registered.user).not.toHaveProperty('password');
    const signedIn = await auth.api.signInEmail({ body: { email, password: 'Strong-local-password-123' } });
    expect(signedIn.token).toBeTruthy();
    await expect(auth.api.signInEmail({ body: { email, password: 'incorrect' } })).rejects.toThrow();
    const roles = await db.roleAssignment.findMany({ where: { userId: registered.user.id } });
    expect(roles.map(role => role.role)).toEqual(['Member']);
    const events = await db.auditEvent.findMany({ where: { actorId: registered.user.id } });
    expect(events.map(event => event.action)).toContain('identity.registered');
    expect(events.map(event => event.action)).toContain('identity.session.created');
    expect(JSON.stringify(events)).not.toContain('Strong-local-password');
  });
  it('keeps audit evidence append-only at the database boundary', async () => {
    const event = await db.auditEvent.create({ data: { action: 'test.append-only' } });
    await expect(db.auditEvent.update({ where: { id: event.id }, data: { action: 'tampered' } })).rejects.toThrow();
    await expect(db.auditEvent.delete({ where: { id: event.id } })).rejects.toThrow();
    expect((await db.auditEvent.findUniqueOrThrow({ where: { id: event.id } })).action).toBe('test.append-only');
  });
});
