export interface FinancialPolicy {
  readonly version: string;
  readonly refundRule: string;
  readonly invoiceRule: string;
  quote(subtotal: bigint): { subtotalMinor: bigint; taxMinor: bigint; amountMinor: bigint };
}
export class DevelopmentFinancialPolicy implements FinancialPolicy {
  readonly version = 'development-v1';
  readonly refundRule = 'manual-review';
  readonly invoiceRule = 'local-receipt';
  constructor(private taxBasisPoints = 0n) {
    if (taxBasisPoints < 0n || taxBasisPoints > 10000n) throw new Error('Invalid tax configuration');
  }
  quote(subtotal: bigint) {
    const tax = subtotal * this.taxBasisPoints / 10000n;
    return { subtotalMinor: subtotal, taxMinor: tax, amountMinor: subtotal + tax };
  }
}
