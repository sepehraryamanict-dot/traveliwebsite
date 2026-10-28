import {z} from 'zod';
import {amount,bounded,minor} from './money';
const currency=z.string().regex(/^[A-Z]{3}$/),id=z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
export const liabilityAccount=z.enum(['PARTNER_HELD','PARTNER_RESERVE','PARTNER_DISPUTED','PARTNER_AVAILABLE','PARTNER_INFLIGHT','REFUND_HELD']);
export const ledgerAccount=z.enum(['FUNDS','RECOVERY_RECEIVABLE','COVERAGE_PAYABLE','PLATFORM_SHARE',...liabilityAccount.options]);
const entry=z.object({account:ledgerAccount,direction:z.enum(['DEBIT','CREDIT']),amountMinor:minor.refine(v=>BigInt(v)>0n),currency,allocationId:id.nullable()}).strict().refine(row=>['FUNDS','PLATFORM_SHARE'].includes(row.account)||row.allocationId!==null,'Allocation required');
export type LedgerEntry=z.infer<typeof entry>;
/** Accounting validation only. Posting authority and source proof belong to the repository. */
export function validateJournal(inputCurrency:string,input:unknown){
 const expected=currency.parse(inputCurrency),entries=z.array(entry).min(2).max(500).parse(input);
 let debit=0n,credit=0n;
 for(const row of entries){if(row.currency!==expected)throw new Error('CURRENCY_MISMATCH');if(row.direction==='DEBIT')debit=bounded(debit+amount(row.amountMinor));else credit=bounded(credit+amount(row.amountMinor));}
 if(debit!==credit)throw new Error('UNBALANCED_JOURNAL');return entries;
}
const movement=z.object({allocationId:id,currency,from:liabilityAccount,to:liabilityAccount,amountMinor:minor.refine(v=>BigInt(v)>0n),sourceBalanceMinor:minor}).strict();
/** Pure conservation; the caller must lock and derive sourceBalance from the ledger. */
export function moveLiability(input:unknown):LedgerEntry[]{
 const command=movement.parse(input);if(command.from===command.to)throw new Error('INVALID_MOVEMENT');
 if(amount(command.amountMinor)>amount(command.sourceBalanceMinor))throw new Error('INSUFFICIENT_OBLIGATION');
 return [{allocationId:command.allocationId,currency:command.currency,account:command.from,direction:'DEBIT',amountMinor:command.amountMinor},{allocationId:command.allocationId,currency:command.currency,account:command.to,direction:'CREDIT',amountMinor:command.amountMinor}];
}
