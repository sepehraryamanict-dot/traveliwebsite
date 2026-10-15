import { request } from '@playwright/test';
import { appOrigin } from './origin';

// Compile these development routes before timing the actual browser interactions.
export default async function prepareDevelopmentRoutes() {
  const context = await request.newContext({ baseURL: appOrigin, timeout: 120000 });
  try {
    // Compile cold catalog/cart/privacy modules and the export API before browser actions.
    // Trace showed a first API compilation refreshing the page during its in-flight request.
    const routes: [string, number][] = [['/fa',200],['/api/auth/get-session',200],['/fa/admin/products',200],['/fa/jeweli/sample-ring',200],['/fa/travel-shop/sample-tent',200],['/fa/cart',200],['/fa/account/privacy',200],['/api/account/privacy',401]];
    for (const [path, expectedStatus] of routes) {
      const started = Date.now();
      const response = await context.get(path);
      console.info(`Development route readiness: ${path} status ${response.status()} in ${Date.now() - started}ms`);
      if (response.status() !== expectedStatus) throw new Error(`Route readiness failed: ${path}`);
    }
  } finally { await context.dispose(); }
}
