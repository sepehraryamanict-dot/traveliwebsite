import { test, expect } from '@playwright/test';
test('local webhook upgrades once and rejects altered callbacks', async ({ page }) => {
  await page.goto('/fa/register');
  await page.getByLabel('نام').fill('عضو VIP');
  await page.getByLabel('ایمیل').fill(`upgrade-${Date.now()}@example.test`);
  await page.getByLabel('رمز عبور').fill('Local-user-password-123');
  await page.getByRole('button', { name: 'ثبت‌نام' }).click();
  await expect(page).toHaveURL('http://127.0.0.1:3000/fa');
  const checkout = await page.request.post('/api/orders', { headers: { origin: 'http://127.0.0.1:3000' }, data: { planVersionId: 'vip-v1', idempotencyKey: 'upgrade-once', amountMinor: '1', tier: 'VIP' } });
  expect(checkout.status()).toBe(201);
  const order = await checkout.json();
  expect(order.amountMinor).toBe('2000000');
  const paid = await page.request.post('/api/payments/local/complete', { headers: { origin: 'http://127.0.0.1:3000' }, data: { orderId: order.id, outcome: 'success' } });
  expect(paid.status()).toBe(200);
  const receipt = await paid.json();
  for (let index = 0; index < 2; index++) {
    const replay = await page.request.post('/api/payments/webhook', { headers: { 'content-type': 'application/json', 'x-payment-signature': receipt.webhook.signature }, data: receipt.webhook.body });
    expect(replay.status()).toBe(200);
    expect((await replay.json()).replayed).toBe(true);
  }
  const invalid = await page.request.post('/api/payments/webhook', { headers: { 'content-type': 'application/json', 'x-payment-signature': receipt.webhook.signature }, data: receipt.webhook.body.replace('2000000', '1') });
  expect(invalid.status()).toBe(403);
  await page.goto('/fa/gallery');
  await expect(page.getByText('قفل شده', { exact: true })).toHaveCount(0);
  expect((await page.request.get('/api/gallery/vip-sample/media')).status()).toBe(200);
});
