import { checkReadiness } from '../../../modules/operations/readiness';
import { db } from '../../../lib/db';
import { correlationId, logEvent } from '../../../lib/observability/logging';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const requestId = correlationId(request.headers.get('x-request-id'));
  const result = await checkReadiness(process.env, async () => {
    await db.$queryRaw`SELECT 1`;
    return await db.planVersion.count({ where: { id: { in: ['public-v1', 'exclusive-v1', 'vip-v1'] } } }) === 3;
  });
  logEvent(result.ready ? 'info' : 'error', 'readiness.checked', { requestId, ready: result.ready });
  return Response.json({ status: result.ready ? 'ready' : 'unavailable', requestId }, { status: result.ready ? 200 : 503, headers: { 'cache-control': 'no-store', 'x-request-id': requestId } });
}
