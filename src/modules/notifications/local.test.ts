import { expect, test } from 'vitest';
import { LocalEmailProvider, LocalAnalyticsProvider, DisabledAIProvider } from './local';
test('email deliveries and consented analytics are deterministic and idempotent', async () => {
  const email = new LocalEmailProvider();
  expect(await email.send({ key: 'welcome-1', recipient: 'a@example.test', template: 'welcome' })).toEqual({ reference: 'local-email:welcome-1' });
  await email.send({ key: 'welcome-1', recipient: 'a@example.test', template: 'welcome' });
  expect(email.deliveries.size).toBe(1);
  const analytics = new LocalAnalyticsProvider();
  await analytics.track({ key: 'page-1', event: 'gallery.opened', consented: false });
  expect(analytics.events.size).toBe(0);
  await analytics.track({ key: 'page-1', event: 'gallery.opened', consented: true });
  await analytics.track({ key: 'page-1', event: 'gallery.opened', consented: true });
  expect(analytics.events.size).toBe(1);
  await expect(new DisabledAIProvider().generate()).rejects.toThrow('AI_DISABLED');
});
