import {z} from 'zod';
import {money} from '../../payments/money';
import {DevelopmentFinancialPolicy,type FinancialPolicy} from '../../orders/policy';
import {cartItem,commerceLimits} from './cart';
const currencyCode=z.string().regex(/^[A-Z]{3}$/);
const price=z.string().max(19).regex(/^[1-9]\d*$/).refine(value=>value.length<=19&&/^[1-9]\d*$/.test(value)&&BigInt(value)<=9223372036854775807n,'Invalid price');
const approvedLine=cartItem.extend({publishedRevisionId:z.string().min(1).max(120),title:z.string().trim().min(1).max(180),sku:z.string().trim().min(1).max(80),currency:currencyCode,unitPriceMinor:price}).strict();
const approvedLines=z.array(approvedLine).min(1).max(commerceLimits.lines).refine(lines=>new Set(lines.map(line=>line.productId)).size===lines.length,'Duplicate quote product');
export interface CommerceFinancialPolicy extends FinancialPolicy{
 readonly settlementCurrency:string;
 quote(subtotal:bigint):{subtotalMinor:bigint;taxMinor:bigint;shippingMinor:bigint;amountMinor:bigint};
}
/** Local fixture adapter. Production selection requires an explicitly approved policy. */
export class DevelopmentCommercePolicy implements CommerceFinancialPolicy{
 readonly version='development-commerce-v1';readonly refundRule='manual-review';readonly invoiceRule='local-receipt';
 private readonly financial:DevelopmentFinancialPolicy;
 constructor(readonly settlementCurrency='IRR',taxBasisPoints=0n,private readonly shippingMinor=0n){
  currencyCode.parse(settlementCurrency);if(typeof taxBasisPoints!=='bigint')throw new Error('INVALID_POLICY');this.financial=new DevelopmentFinancialPolicy(taxBasisPoints);money(shippingMinor,settlementCurrency,settlementCurrency);
 }
 quote(subtotal:bigint){money(subtotal,this.settlementCurrency,this.settlementCurrency);const financial=this.financial.quote(subtotal);return {...financial,shippingMinor:this.shippingMinor,amountMinor:money(financial.amountMinor+this.shippingMinor,this.settlementCurrency,this.settlementCurrency)};}
}
/** Shared financial boundary for physical and digital server-approved subtotals. */
export function quoteSubtotal(input:bigint,policy:CommerceFinancialPolicy){
 const currency=currencyCode.parse(policy.settlementCurrency);const policyVersion=z.string().min(1).max(120).regex(/^[a-zA-Z0-9._-]+$/).parse(policy.version);
 const subtotal=money(input,currency,currency);
 const raw=policy.quote(subtotal);if(raw.subtotalMinor!==subtotal)throw new Error('INVALID_POLICY');
 const tax=money(raw.taxMinor,currency,currency);const shipping=money(raw.shippingMinor,currency,currency);const total=money(raw.amountMinor,currency,currency);
 if(total!==money(subtotal+tax+shipping,currency,currency))throw new Error('INVALID_POLICY');
 return {currency,policyVersion,subtotalMinor:subtotal.toString(),taxMinor:tax.toString(),shippingMinor:shipping.toString(),amountMinor:total.toString()};
}
/** Input must be built from approved server projections, after repository eligibility checks. */
export function quoteCart(input:unknown,policy:CommerceFinancialPolicy){
 const currency=currencyCode.parse(policy.settlementCurrency);
 const lines=approvedLines.parse(input).map(line=>{const unit=money(line.unitPriceMinor,line.currency,currency);const total=money(unit*BigInt(line.quantity),currency,currency);return {...line,lineTotalMinor:total.toString()};});
 const subtotal=money(lines.reduce((sum,line)=>sum+BigInt(line.lineTotalMinor),0n),currency,currency);
 return {lines,...quoteSubtotal(subtotal,policy)};
}
