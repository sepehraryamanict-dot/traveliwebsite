import type {PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {PartnerRankings} from './snapshot';
import {partnerId,expectedVersionInput,requestKeyInput} from '../domain/validation';
import {rankingPolicyInput} from './policy';
export type RankingFormState={status:'idle'|'success'|'error';message?:string;requestKey?:string};
export async function runRankingCommand(actorId:string,data:FormData,client:PrismaClient,eliUserId?:string):Promise<RankingFormState>{
 const intent=z.enum(['create','APPROVE','ACTIVATE','WITHDRAW','rebuild']).parse(data.get('intent')),key=requestKeyInput.parse(data.get('requestKey')),repo=new PartnerRankings(client,{eliUserId});
 if(intent==='create'){
  const json=data.get('definition');let definition:unknown;
  if(typeof json==='string'&&json.trim()){if(json.length>16000)throw new Error('INVALID_INPUT');definition=JSON.parse(json);}
  else{const weight=(name:string)=>z.number().int().min(0).max(10000).parse(Number(data.get(name))),dispatch=weight('dispatchWeight'),review=weight('reviewWeight');definition={scope:data.get('scope'),cohort:data.get('cohort'),windowMs:Number(data.get('windowDays'))*86400000,minimumDeliveredUnits:Number(data.get('minimumDeliveredUnits')),criteria:[...(dispatch?[{metric:'ON_TIME_DISPATCH',weightBps:dispatch,minimumSamples:Number(data.get('dispatchMinimum'))}]:[]),...(review?[{metric:'PURCHASE_REVIEW',weightBps:review,minimumSamples:Number(data.get('reviewMinimum'))}]:[])],ties:'PARTNER_ID_ASC',volume:'DISPLAY_ONLY',reviewWindow:'CURRENT_ELIGIBLE_REVISION'};}
  await repo.createDraft(actorId,rankingPolicyInput.parse(definition),key);
 }else{
  const id=partnerId.parse(data.get('id'));expectedVersionInput.parse(Number(data.get('version')));
  if(intent==='rebuild'){const cutoff=z.iso.datetime().parse(data.get('cutoff'));await repo.rebuildRanking(actorId,id,new Date(cutoff));}
  else await repo.decide(actorId,id,Number(data.get('version')),intent,String(data.get('reason')??''),key);
 }
 return {status:'success',message:'عملیات رتبه‌بندی ثبت شد؛ وضعیت تازه را بررسی کنید.',requestKey:crypto.randomUUID()};
}
