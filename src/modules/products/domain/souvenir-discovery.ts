import {z} from 'zod';
export const originId=z.string().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const souvenirDiscoverySchema=z.object({local:z.boolean(),craft:z.boolean(),homemade:z.boolean(),organicStatus:z.enum(['NOT_CLAIMED','CLAIMED','VERIFIED']),organicEvidence:z.string().trim().min(1).max(2000).optional(),provinceId:originId.optional(),cityId:originId.optional()}).strict().superRefine((v,c)=>{
 if(v.cityId&&!v.provinceId)c.addIssue({code:'custom',path:['cityId'],message:'A city requires its province'});
 if(v.organicStatus==='VERIFIED'&&!v.organicEvidence)c.addIssue({code:'custom',path:['organicEvidence'],message:'Verified organic claim needs evidence'});
});
export type SouvenirDiscoveryInput=z.infer<typeof souvenirDiscoverySchema>;
export type SouvenirDiscoverySnapshot=SouvenirDiscoveryInput&{provinceName?:string;cityName?:string};
export function parseSouvenirDiscovery(input:unknown):SouvenirDiscoveryInput{return souvenirDiscoverySchema.parse(input);}
export function validateDiscoveryForPublication(input:SouvenirDiscoveryInput):void{parseSouvenirDiscovery(input);if((input.local||input.craft)&&(!input.provinceId||!input.cityId))throw new Error('MISSING_ORIGIN');}
