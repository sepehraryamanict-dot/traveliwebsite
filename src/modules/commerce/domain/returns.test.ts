import {expect,test} from 'vitest';
import {claimUnitAmounts} from './returns';

test('partial unit refunds partition the immutable gross and each obligation exactly once',()=>{
 expect(claimUnitAmounts({quantity:2,amountMinor:'226',partnerMinor:'206',platformMinor:'20',reserveMinor:'10'})).toEqual([{ordinal:0,gross:'113',partner:'103',platform:'10',reserve:'5'},{ordinal:1,gross:'113',partner:'103',platform:'10',reserve:'5'}]);
 expect(claimUnitAmounts({quantity:3,amountMinor:'7',partnerMinor:'4',platformMinor:'3',reserveMinor:'1'})).toEqual([{ordinal:0,gross:'3',partner:'2',platform:'1',reserve:'1'},{ordinal:1,gross:'2',partner:'1',platform:'1',reserve:'0'},{ordinal:2,gross:'2',partner:'1',platform:'1',reserve:'0'}]);
 expect(()=>claimUnitAmounts({quantity:2,amountMinor:'10',partnerMinor:'11',platformMinor:'0',reserveMinor:'0'})).toThrow();
});
