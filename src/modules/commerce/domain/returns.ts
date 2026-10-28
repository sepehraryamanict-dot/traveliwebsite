import {z} from 'zod';
import {minor,amount} from '../../settlements/domain/money';
import {apportion} from '../../settlements/domain/policy';
const input=z.object({quantity:z.number().int().min(1).max(99),amountMinor:minor,partnerMinor:minor,platformMinor:minor,reserveMinor:minor}).strict();
/** Stable unit ordinals prevent a second partial claim from reusing rounding remainders. */
export function claimUnitAmounts(raw:unknown){
 const v=input.parse(raw),gross=amount(v.amountMinor),partner=amount(v.partnerMinor),reserve=amount(v.reserveMinor);
 if(gross!==partner+amount(v.platformMinor)||reserve>partner||gross<=0n)throw new Error('INVALID_CLAIM_ALLOCATION');
 const ids=Array.from({length:v.quantity},(_,i)=>String(i).padStart(2,'0')),grosses=apportion(gross,ids.map(id=>({id,weight:1n})));
 const partners=partner?apportion(partner,ids.map(id=>({id,weight:grosses.get(id)!}))):new Map(ids.map(id=>[id,0n]));
 const reserves=reserve?apportion(reserve,ids.map(id=>({id,weight:partners.get(id)!}))):new Map(ids.map(id=>[id,0n]));
 return ids.map((id,ordinal)=>({ordinal,gross:grosses.get(id)!.toString(),partner:partners.get(id)!.toString(),platform:(grosses.get(id)!-partners.get(id)!).toString(),reserve:reserves.get(id)!.toString()}));
}
