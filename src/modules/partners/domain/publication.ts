import {z} from 'zod';
import {partnerId} from './validation';
export const listingTargetInput=z.object({kind:z.enum(['PRODUCT','TOUR','STAY']),id:partnerId,revisionId:partnerId}).strict();
export const partnerChannelInput=z.enum(['JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP','TOURS','STAYS']);
export const publicPartnerProfile=z.object({businessName:z.string(),description:z.string(),country:z.string(),province:z.string(),city:z.string(),links:z.array(z.string()),channels:z.array(partnerChannelInput)}).strict();
export function canonicalJSON(value:unknown):string{
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonicalJSON).join(',')+']';
 return '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>JSON.stringify(key)+':'+canonicalJSON(v)).join(',')+'}';
}
