import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import type { PrismaClient } from '@prisma/client';
import { assignPublic } from '../../modules/membership/infrastructure';
export function createAuth(database: PrismaClient) {
  return betterAuth({
    database: prismaAdapter(database, { provider: 'postgresql' }),
    baseURL: process.env.APP_URL,
    secret: process.env.AUTH_SECRET,
    emailAndPassword: { enabled: true, minPasswordLength: 12 },
    session: { expiresIn: 60 * 60 * 24 * 7 },
    advanced: { database: { generateId: () => crypto.randomUUID() } },
    logger: { level: 'error' },
    databaseHooks: {
      user: { create: { after: async user => {
        await database.$transaction([
          database.roleAssignment.create({ data: { userId: user.id, role: 'Member' } }),
          database.auditEvent.create({ data: { actorId: user.id, action: 'identity.registered', resourceId: user.id } }),
        ]);
        await assignPublic(database, user.id);
      } } },
      session: { create: { after: async session => {
        await database.auditEvent.create({ data: { actorId: session.userId, action: 'identity.session.created', resourceId: session.id } });
      } } },
    },
  });
}
