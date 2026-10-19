import { z } from 'zod';
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url().refine(value => /^postgres(ql)?:/.test(value)),
  AUTH_SECRET: z.string().min(32),
  APP_URL: z.string().url().refine(value => /^https?:/.test(value)),
  SETTLEMENT_CURRENCY: z.string().regex(/^[A-Z]{3}$/).default('IRR'),
  PAYMENT_PROVIDER: z.enum(['local', 'external']).default('local'),
  AI_ENABLED: z.enum(['false']).default('false'),
}).superRefine((value, context) => {
  if (value.NODE_ENV === 'production' && value.PAYMENT_PROVIDER === 'local') {
    context.addIssue({ code: 'custom', path: ['PAYMENT_PROVIDER'], message: 'Local payment is not permitted in production' });
  }
  if (value.NODE_ENV === 'production' && !value.APP_URL.startsWith('https://')) {
    context.addIssue({ code: 'custom', path: ['APP_URL'], message: 'Production requires HTTPS' });
  }
});
export function loadEnvironment(input: Record<string, string | undefined>) {
  const value = schema.parse(input);
  return { nodeEnv: value.NODE_ENV, databaseUrl: value.DATABASE_URL, authSecret: value.AUTH_SECRET, appUrl: value.APP_URL, currency: value.SETTLEMENT_CURRENCY, paymentProvider: value.PAYMENT_PROVIDER, aiEnabled: false as const };
}
