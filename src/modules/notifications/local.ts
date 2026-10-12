import type { EmailProvider, AnalyticsProvider, AIProvider } from './ports';
export class LocalEmailProvider implements EmailProvider {
  deliveries = new Map<string, { template: string }>();
  async send(input: { key: string; recipient: string; template: 'welcome' | 'receipt' }): Promise<{ reference: string }> {
    this.deliveries.set(input.key, { template: input.template });
    return { reference: `local-email:${input.key}` };
  }
}
export class LocalAnalyticsProvider implements AnalyticsProvider {
  events = new Map<string, string>();
  async track(input: { key: string; event: string; consented: boolean }): Promise<void> { if (input.consented) this.events.set(input.key, input.event); }
}
export class DisabledAIProvider implements AIProvider { async generate(): Promise<string> { throw new Error('AI_DISABLED'); } }
export const localEmail = new LocalEmailProvider();
