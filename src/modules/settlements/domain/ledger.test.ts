import {expect,test} from 'vitest';
import {validateJournal,moveLiability} from './ledger';
const funded=[{account:'FUNDS',direction:'DEBIT',amountMinor:'100',currency:'IRR',allocationId:null},{account:'PARTNER_HELD',direction:'CREDIT',amountMinor:'90',currency:'IRR',allocationId:'supplier-a'},{account:'PLATFORM_SHARE',direction:'CREDIT',amountMinor:'10',currency:'IRR',allocationId:'supplier-a'}];
test('a journal preserves exact bounded integer debit/credit equality and one currency',()=>{
 expect(validateJournal('IRR',funded)).toEqual(funded);
 for(const rows of [[...funded,{...funded[0],amountMinor:'1'}],funded.map((r,i)=>i===1?{...r,currency:'USD'}:r),funded.map((r,i)=>i===0?{...r,amountMinor:'-100'}:r),funded.map((r,i)=>i===0?{...r,amountMinor:'9223372036854775808'}:r),[{...funded[0],amountMinor:'0'},...funded.slice(1)],funded.map((r,i)=>i===1?{...r,allocationId:null}:r)])expect(()=>validateJournal('IRR',rows)).toThrow();
});
test('movement cannot spend a negative or unavailable obligation or cross a supplier boundary',()=>{
 expect(moveLiability({allocationId:'a',currency:'IRR',from:'PARTNER_HELD',to:'PARTNER_AVAILABLE',amountMinor:'5',sourceBalanceMinor:'10'})).toEqual([{allocationId:'a',currency:'IRR',account:'PARTNER_HELD',direction:'DEBIT',amountMinor:'5'},{allocationId:'a',currency:'IRR',account:'PARTNER_AVAILABLE',direction:'CREDIT',amountMinor:'5'}]);
 for(const amountMinor of ['11','-1','0','9223372036854775808'])expect(()=>moveLiability({allocationId:'a',currency:'IRR',from:'PARTNER_AVAILABLE',to:'PARTNER_INFLIGHT',amountMinor,sourceBalanceMinor:'10'})).toThrow();
 expect(()=>moveLiability({allocationId:'a',currency:'IRR',from:'PARTNER_AVAILABLE',to:'PARTNER_AVAILABLE',amountMinor:'1',sourceBalanceMinor:'10'})).toThrow();
});
