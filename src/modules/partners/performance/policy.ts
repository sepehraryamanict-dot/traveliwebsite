import {z} from 'zod';
import {partnerChannelInput} from '../domain/publication';
const criterion=z.object({metric:z.enum(['ON_TIME_DISPATCH','PURCHASE_REVIEW']),weightBps:z.number().int().min(1).max(10000),minimumSamples:z.number().int().min(1).max(2147483647)}).strict();
/** No defaults: every number and supported interpretation must be explicitly submitted. */
export const rankingPolicyInput=z.object({scope:z.enum(['REAL','TEST_ONLY']),cohort:partnerChannelInput,windowMs:z.number().int().min(1).max(31622400000),minimumDeliveredUnits:z.number().int().min(1).max(2147483647),criteria:z.array(criterion).min(1).max(2),ties:z.literal('PARTNER_ID_ASC'),volume:z.literal('DISPLAY_ONLY'),reviewWindow:z.literal('CURRENT_ELIGIBLE_REVISION')}).strict().superRefine((p,c)=>{
 if(p.criteria.reduce((n,x)=>n+x.weightBps,0)!==10000)c.addIssue({code:'custom',message:'Weights must total 10000'});
 if(new Set(p.criteria.map(x=>x.metric)).size!==p.criteria.length)c.addIssue({code:'custom',message:'Duplicate criterion'});
});
export type RankingPolicy=z.infer<typeof rankingPolicyInput>;
