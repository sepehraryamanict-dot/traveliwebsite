import { createHmac } from 'node:crypto';
import { LocalPaymentProvider } from './local';
import { DevelopmentFinancialPolicy } from '../orders/policy';
export function localPaymentProvider() {
  if (process.env.NODE_ENV === 'production' || process.env.PAYMENT_PROVIDER && process.env.PAYMENT_PROVIDER !== 'local') throw new Error('LOCAL_PAYMENT_DISABLED');
  const secret = process.env.PAYMENT_WEBHOOK_SECRET ?? process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('Invalid webhook configuration');
  return new LocalPaymentProvider(createHmac('sha256', secret).update('traveli-local-payments-v1').digest('hex'));
}
export function financialPolicy() { return new DevelopmentFinancialPolicy(BigInt(process.env.LOCAL_TAX_BASIS_POINTS ?? '0')); }
