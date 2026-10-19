import { z } from 'zod';
import { requireRole } from '../../../../lib/auth/guards';
import { apiError, requireSameOrigin } from '../../../../lib/http';
import { db } from '../../../../lib/db';
import { contentService, previewService } from '../../../../modules/content/infrastructure';
import { states } from '../../../../modules/content/domain/workflow';
export async function GET() {
  try { await requireRole('Admin'); return Response.json(await db.content.findMany(), { headers: { 'cache-control': 'no-store' } }); } catch (error) { return apiError(error); }
}
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireRole('Admin');
    const actor = { id: user.id, roles: user.roles.map(role => role.role) };
    const body = await request.json();
    const operation = z.enum(['create', 'edit', 'move', 'preview', 'revokePreview']).parse(body.operation);
    if (operation === 'create') return Response.json(await contentService.create(actor, body.content), { status: 201 });
    const id = z.string().min(1).parse(body.id);
    if (operation === 'preview') return Response.json({ token: await previewService.issue(actor, id) });
    if (operation === 'revokePreview') { await previewService.revoke(actor, z.string().parse(body.token)); return Response.json({ revoked: true }); }
    const version = z.number().int().positive().parse(body.version);
    const result = operation === 'edit' ? await contentService.edit(actor, id, version, body.content) : await contentService.move(actor, id, version, z.enum(states).parse(body.state));
    return Response.json(result);
  } catch (error) { return apiError(error); }
}
