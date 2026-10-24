import {z} from 'zod';
export const editorialId=z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>{const d=new Date(value+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;},'Invalid date');
const criterion=z.object({id:z.string().min(1).max(80).regex(/^[a-z0-9-]+$/),label:z.string().trim().min(1).max(180),description:z.string().trim().max(1000).optional(),weight:z.number().int().min(0).max(100),active:z.boolean(),mandatory:z.boolean(),critical:z.boolean()}).strict();
export const profileInput=z.object({categoryId:editorialId,title:z.string().trim().min(1).max(180),coverageThreshold:z.number().int().min(1).max(100).default(80),criteria:z.array(criterion).min(1).max(30)}).strict().superRefine((p,ctx)=>{
 if(new Set(p.criteria.map(c=>c.id)).size!==p.criteria.length)ctx.addIssue({code:'custom',message:'Duplicate criterion'});
 if(p.criteria.filter(c=>c.active).reduce((sum,c)=>sum+c.weight,0)!==100)ctx.addIssue({code:'custom',message:'Active weights must total100'});
 if(p.criteria.some(c=>c.active&&c.weight===0))ctx.addIssue({code:'custom',message:'Active criterion needs positive weight'});
});
export const criterionScore=z.object({criterionId:z.string().min(1).max(80),score:z.number().min(1).max(5).refine(n=>Number.isInteger(n*2),'Use half points').nullable(),notApplicable:z.boolean(),note:z.string().trim().max(1000).optional(),criticalResult:z.enum(['PASS','FAIL','UNKNOWN']).optional()}).strict();
export const evaluationInput=z.object({profileRevisionId:editorialId,targetUse:z.string().trim().min(1).max(500),summary:z.string().trim().min(1).max(4000),reviewedDate:date,scores:z.array(criterionScore).min(1).max(30),privateEvidence:z.string().trim().max(8000).default('')}).strict();
const safeUrl=z.string().trim().max(2000).url().refine(value=>{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;},'Unsafe external URL');
export const mediaInput=z.object({stage:z.enum(['INITIAL','ONE_YEAR','THREE_YEAR']),platform:z.enum(['YOUTUBE','INSTAGRAM','OTHER']),url:safeUrl,title:z.string().trim().min(1).max(180),summary:z.string().trim().max(2000),publishedDate:date,sortOrder:z.number().int().min(0).max(10000)}).strict();
export const claimTypes=['ELI_REVIEWED','ELI_RECOMMENDED','ELI_CHOICE','ELI_PREMIUM','TRAVELI_VERIFIED','AUTHENTICITY','ORGANIC'] as const;
export const claimInput=z.object({type:z.enum(claimTypes),scope:z.string().trim().min(1).max(500),explanation:z.string().trim().min(1).max(2000),privateEvidence:z.string().trim().min(5).max(8000),evaluationRevisionId:editorialId.optional(),issuedDate:date,reviewDate:date,expiryDate:date}).strict().superRefine((c,ctx)=>{
 if(c.reviewDate<=c.issuedDate||c.expiryDate<c.reviewDate)ctx.addIssue({code:'custom',message:'Review/expiry dates must follow issuance'});
 if(c.type.startsWith('ELI_')&&!c.evaluationRevisionId)ctx.addIssue({code:'custom',message:'Eli title requires evaluation'});
});
export type ProfileInput=z.infer<typeof profileInput>;
export type EvaluationInput=z.infer<typeof evaluationInput>;
export type MediaInput=z.infer<typeof mediaInput>;
export type ClaimInput=z.infer<typeof claimInput>;
export type EditorialKind='EVALUATION'|'MEDIA'|'CLAIM';
export function parseEditorial(kind:EditorialKind,input:unknown){if(kind==='EVALUATION')return evaluationInput.parse(input);if(kind==='MEDIA')return mediaInput.parse(input);if(kind==='CLAIM')return claimInput.parse(input);throw new Error('VALIDATION');}
export function assertEli(actorId:string,configuredId:string|undefined){if(!configuredId?.trim()||actorId!==configuredId)throw new Error('ELI_APPROVAL_REQUIRED');}
export function scoreEvaluation(rawProfile:unknown,rawScores:unknown){
 const profile=profileInput.parse(rawProfile),scores=z.array(criterionScore).max(30).parse(rawScores),active=profile.criteria.filter(c=>c.active);
 if(new Set(scores.map(s=>s.criterionId)).size!==scores.length||scores.some(s=>!active.some(c=>c.id===s.criterionId)))throw new Error('INVALID_CRITERIA');
 const byId=new Map(scores.map(s=>[s.criterionId,s]));let applicable=0,assessed=0,total=0,mandatory=true,critical=true;
 for(const c of active){const s=byId.get(c.id);
  if(s?.notApplicable){if(c.mandatory||c.critical||s.score!==null)throw new Error('INVALID_NA');continue;}
  applicable+=c.weight;
  if(s?.score!==null&&s?.score!==undefined){assessed+=c.weight;total+=c.weight*s.score;}else if(c.mandatory)mandatory=false;
  if(c.critical&&(s?.criticalResult!=='PASS'||s.score===null))critical=false;
 }
 const coverage=applicable?assessed/applicable*100:0,overall=assessed?Math.round(total/assessed*100)/100:null;
 const publishable=overall!==null&&mandatory&&coverage+1e-9>=profile.coverageThreshold;
 return {overall,coverage:Math.round(coverage*100)/100,publishable,badgeEligible:publishable&&critical};
}
export function adjustedRating(count:number,mean:number|null,priorMean:number,priorWeight:number){
 z.number().int().min(0).parse(count);z.number().min(1).max(5).parse(priorMean);z.number().positive().finite().parse(priorWeight);
 if(count===0)return null;z.number().min(1).max(5).parse(mean);
 return (count*mean!+priorWeight*priorMean)/(count+priorWeight);
}
export const claimLabels:Record<ClaimInput['type'],string>={ELI_REVIEWED:'بررسی‌شده توسط الی',ELI_RECOMMENDED:'توصیه‌شده برای کاربرد مشخص',ELI_CHOICE:'انتخاب الی',ELI_PREMIUM:'انتخاب ممتاز الی',TRAVELI_VERIFIED:'تأیید تراولی',AUTHENTICITY:'اصالت بررسی‌شده',ORGANIC:'ادعای ارگانیک بررسی‌شده'};
export type PublicProfile={id:string;profileId:string;version:number;definition:ProfileInput};
export type PublicEvaluation={id:string;profileId:string;profileVersion:number;profile:ProfileInput;scores:EvaluationInput['scores'];overall:number;coverage:number;summary:string;targetUse:string;reviewedDate:string;approvedAt:string};
export type PublicMedia=MediaInput&{id:string};
export type PublicClaim=Omit<ClaimInput,'privateEvidence'|'evaluationRevisionId'>&{id:string};
export type ProductEditorialView={status:'ready';evaluation:PublicEvaluation|null;media:PublicMedia[];claims:PublicClaim[]}|{status:'unavailable'};
