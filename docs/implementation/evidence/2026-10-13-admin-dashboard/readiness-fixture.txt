import { request } from '@playwright/test';
import { appOrigin } from './origin';

// Compile these development routes before timing the actual browser interactions.
export default async function prepareDevelopmentRoutes() {
  const context = await request.newContext({ baseURL: appOrigin, timeout: 120000 });
  try {
    for (const path of ['/fa', '/api/auth/get-session', '/fa/admin/products']) {
      const started = Date.now();
      const response = await context.get(path);
      console.info(`Development route readiness: ${path} status ${response.status()} in ${Date.now() - started}ms`);
      if (response.status() !== 200) throw new Error(`Route readiness failed: ${path}`);
    }
  } finally { await context.dispose(); }
}
