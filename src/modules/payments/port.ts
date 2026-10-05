export type PaymentEvent = { eventId: string; orderId: string; providerReference: string; amountMinor: string; currency: string; outcome: 'success' | 'failed' };
export interface PaymentProvider {
  readonly name: string;
  createCheckout(order: { id: string; amountMinor: bigint; currency: string }): Promise<{ reference: string; checkoutUrl: string }>;
  verify(rawBody: string, signature: string): PaymentEvent;
}
