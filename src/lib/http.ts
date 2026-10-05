import { ZodError } from 'zod';
export function apiError(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  const status = message === 'AUTH_REQUIRED' ? 401 : message === 'FORBIDDEN' ? 403 : message === 'CONFLICT' ? 409 : message === 'INVALID_TRANSITION' || error instanceof ZodError ? 400 : 500;
  return Response.json({ error: status === 500 ? 'INTERNAL_ERROR' : message || 'VALIDATION_ERROR' }, { status, headers: { 'cache-control': 'no-store' } });
}
export function requireSameOrigin(request: Request) {
  const origin = new URL(process.env.APP_URL ?? 'http://localhost:3000').origin;
  if (request.headers.get('origin') !== origin) throw new Error('FORBIDDEN');
}
