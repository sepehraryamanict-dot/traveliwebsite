import { ZodError } from 'zod';
import { correlationId, logEvent } from './observability/logging';
export function apiError(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  const status = message === 'AUTH_REQUIRED' ? 401 : message === 'FORBIDDEN' ? 403 : message === 'CONFLICT' ? 409 : message === 'INVALID_TRANSITION' || error instanceof ZodError ? 400 : 500;
  const requestId = correlationId(null);
  const code = status === 500 ? 'INTERNAL_ERROR' : error instanceof ZodError ? 'VALIDATION_ERROR' : message;
  logEvent('error', 'api.failed', { requestId, status, code });
  return Response.json({ error: code, requestId }, { status, headers: { 'cache-control': 'no-store', 'x-request-id': requestId } });
}
export function requireSameOrigin(request: Request) {
  const origin = new URL(process.env.APP_URL ?? 'http://localhost:3000').origin;
  if (request.headers.get('origin') !== origin) throw new Error('FORBIDDEN');
}
