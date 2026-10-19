export function money(value: unknown, currency: string, settlementCurrency: string): bigint {
  if (currency !== settlementCurrency) throw new Error('CURRENCY_MISMATCH');
  if (!(typeof value === 'bigint' || typeof value === 'string' && /^\d+$/.test(value))) throw new Error('INVALID_MONEY');
  const amount = BigInt(value);
  if (amount < 0n || amount > 9223372036854775807n) throw new Error('INVALID_MONEY');
  return amount;
}
export function orderTransition(current: string, next: string) {
  if (current !== 'PENDING' || !['PAID', 'FAILED'].includes(next)) throw new Error('INVALID_TRANSITION');
  return next;
}
