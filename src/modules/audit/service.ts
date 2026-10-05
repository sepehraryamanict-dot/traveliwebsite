import { db } from '../../lib/db';
import type { Prisma } from '@prisma/client';
export async function recordAuditEvent(input: { actorId?: string; action: string; resourceId?: string; metadata?: Prisma.InputJsonObject }) {
  return db.auditEvent.create({ data: input });
}
