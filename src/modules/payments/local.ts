import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { PaymentEvent, PaymentProvider } from './port';
export class LocalPaymentProvider implements PaymentProvider {
  readonly name = 'local';
  constructor(private secret: string) {
    if (secret.length < 32) throw new Error('Invalid webhook secret');
  }
  async createCheckout(order: { id: string }) { return { reference: `local:${order.id}`, checkoutUrl: `/fa/account/subscription?order=${order.id}` }; }
  simulate(input: { orderId: string; amountMinor: string; currency: string; outcome: 'success' | 'failed' }) {
    const body = JSON.stringify({ ...input, eventId: `local:${input.orderId}:${input.outcome}`, providerReference: `local:${input.orderId}` });
    return { body, signature: createHmac('sha256', this.secret).update(body).digest('hex') };
  }
  verify(rawBody: string, signature: string): PaymentEvent {
    if (!/^[a-f0-9]{64}$/.test(signature) || rawBody.length > 16384) throw new Error('FORBIDDEN');
    const expected = createHmac('sha256', this.secret).update(rawBody).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) throw new Error('FORBIDDEN');
    return z.object({ eventId: z.string().min(1).max(150), orderId: z.string().min(1).max(100), providerReference: z.string().min(1).max(150), amountMinor: z.string().regex(/^\d+$/).max(19), currency: z.string().regex(/^[A-Z]{3}$/), outcome: z.enum(['success', 'failed']) }).parse(JSON.parse(rawBody));
  }
}
