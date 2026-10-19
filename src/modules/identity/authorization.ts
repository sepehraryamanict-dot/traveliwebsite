export type SessionIdentity = { userId: string; expiresAt: Date; roles: string[] };
export function authorizeSession(session: SessionIdentity | null, now: Date, role?: string): string {
  if (!session || session.expiresAt.getTime() <= now.getTime()) throw new Error('AUTH_REQUIRED');
  if (role && !session.roles.includes(role) && !session.roles.includes('Super Admin')) throw new Error('FORBIDDEN');
  return session.userId;
}
