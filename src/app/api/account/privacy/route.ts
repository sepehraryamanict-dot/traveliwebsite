import { z } from 'zod';
import { requireUser } from '../../../../lib/auth/guards';
import { apiError, requireSameOrigin } from '../../../../lib/http';
import { privacySummary, recordConsent, requestData, processDataRequest, purposes } from '../../../../modules/privacy/service';
export const runtime = 'nodejs';
export async function GET() {
  try { const user = await requireUser(); return Response.json(await privacySummary(user.id), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (error) { return apiError(error); }
}
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireUser();
    const body = z.discriminatedUnion('action', [z.object({ action: z.literal('consent'), purpose: z.enum(purposes), granted: z.boolean() }), z.object({ action: z.enum(['EXPORT', 'DELETE']) })]).parse(await request.json());
    if (body.action === 'consent') return Response.json(await recordConsent(user.id, body.purpose, body.granted), { headers: { 'cache-control': 'no-store' } });
    const item = await requestData(user.id, body.action);
    await processDataRequest(item.id);
    return Response.json({ id: item.id, status: 'COMPLETED' }, { status: 201, headers: { 'cache-control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
