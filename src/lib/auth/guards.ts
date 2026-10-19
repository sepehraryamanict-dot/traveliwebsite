import { headers } from 'next/headers';
import { auth } from './index';
import { db } from '../db';
import { authorizeSession } from '../../modules/identity/authorization';
export async function requireUser(role?: string) {
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) throw new Error('AUTH_REQUIRED');
  const user = await db.user.findUnique({ where: { id: result.user.id }, include: { roles: true } });
  if (!user || user.deletedAt) throw new Error('AUTH_REQUIRED');
  authorizeSession({ userId: user.id, expiresAt: result.session.expiresAt, roles: user.roles.map(item => item.role) }, new Date(), role);
  return user;
}
export async function requireRole(role: string) { return requireUser(role); }
