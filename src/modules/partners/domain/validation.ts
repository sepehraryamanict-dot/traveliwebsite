import {z} from 'zod';
export const partnerId=z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
export const expectedVersionInput=z.number().int().min(0).max(2147483646);
export const requestKeyInput=z.string().min(8).max(120).regex(/^[a-zA-Z0-9_-]+$/);
const text=(max:number)=>z.string().trim().min(1).max(max);
const url=z.string().trim().max(2000).url().refine(value=>{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;},'HTTPS URL without credentials required');
const shared={businessName:text(180),contactName:text(180),contact:text(320),country:text(120),province:text(120),city:text(120),description:text(4000),links:z.array(url).max(5),agreementVersion:z.literal('partners-v1'),contactPreference:z.enum(['EMAIL','PHONE','TELEGRAM','INSTAGRAM']),requestAssessment:z.boolean()};
const goods=z.object({title:text(180),sku:text(120),specifications:text(8000),priceMinor:z.string().regex(/^[1-9][0-9]{0,18}$/).refine(s=>/^[1-9][0-9]{0,18}$/.test(s)&&BigInt(s)<=9223372036854775807n,'Money overflow'),currency:z.string().regex(/^[A-Z]{3}$/),declaredStock:z.number().int().min(0).max(2147483647),preparationDays:z.number().int().min(0).max(365),shippingTerms:text(2000),returnTerms:text(2000)}).strict();
const service=z.object({title:text(180),location:text(500),description:text(8000),licenseInformation:text(2000),inquiryContact:text(320),capacityInformation:text(2000)}).strict();
export const applicationInput=z.discriminatedUnion('kind',[
 z.object({...shared,kind:z.literal('GOODS'),channels:z.array(z.enum(['JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP'])).min(1).max(3),goods}).strict(),
 z.object({...shared,kind:z.literal('SERVICE'),channels:z.array(z.enum(['TOURS','STAYS'])).min(1).max(2),service}).strict(),
]).superRefine((value,ctx)=>{if(new Set(value.channels).size!==value.channels.length)ctx.addIssue({code:'custom',path:['channels'],message:'Duplicate channel'});if(new Set(value.links).size!==value.links.length)ctx.addIssue({code:'custom',path:['links'],message:'Duplicate link'});});
export type ApplicationInput=z.infer<typeof applicationInput>;
export const applicationPage=z.object({page:z.number().int().min(1).max(100000).default(1),limit:z.number().int().min(1).max(100).default(24)}).strict();
export const reviewReason=text(2000);
