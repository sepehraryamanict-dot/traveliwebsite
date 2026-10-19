import { request } from '@playwright/test';
import { appOrigin } from './origin';

// Compile these development routes before timing the actual browser interactions.
export default async function prepareDevelopmentRoutes() {
  const context = await request.newContext({ baseURL: appOrigin, timeout: 120000 });
  try {
    // Compile modules before timing functional interactions, without changing test deadlines.
    // Cold account trace measured 4–14s first reads and webpack reloads across the journey.
    // Private probes follow the guest redirect; the original probe is denied before issuance.
    const routes: [string, number][] = [['/fa',200],['/api/auth/get-session',200],['/fa/admin/products',200],['/fa/jeweli/sample-ring',200],['/fa/travel-shop/sample-tent',200],['/fa/cart',200],['/fa/account/privacy',200],['/api/account/privacy',401],
      ['/fa/register',200],['/fa/account',200],['/fa/account/profile',200],['/fa/account/membership',200],['/fa/account/orders',200],['/fa/account/photos',200],['/fa/account/photos/readiness',200],['/fa/account/licenses',200],['/api/photos/licenses/readiness/download',403],
      ['/fa/admin/photos',200],['/fa/admin/photos/readiness',200],['/fa/admin/photo-orders',200],['/fa/admin/photo-orders/readiness',200],['/fa/gallery/readiness',404]];
    for (const [path, expectedStatus] of routes) {
      const started = Date.now();
      const response = await context.get(path);
      console.info(`Development route readiness: ${path} status ${response.status()} in ${Date.now() - started}ms`);
      if (response.status() !== expectedStatus) throw new Error(`Route readiness failed: ${path}`);
    }
  } finally { await context.dispose(); }
}
