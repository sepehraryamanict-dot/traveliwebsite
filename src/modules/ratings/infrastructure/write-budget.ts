import type {PrismaClient} from '@prisma/client';
import {z} from 'zod';
export type WriteBudgetOptions={clock?:()=>Date;writeLimit?:number;windowMs?:number};
export async function consumeRatingWriteBudget(client:PrismaClient,actorId:string,options:WriteBudgetOptions={}){
 const now=options.clock?.()??new Date();z.date().parse(now);
 const limit=z.number().int().min(1).max(1000).parse(options.writeLimit??20);
 const windowMs=z.number().int().min(1000).max(3600000).parse(options.windowMs??60000);
 await client.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;
  const user=await tx.user.findUnique({where:{id:actorId},select:{deletedAt:true}});
  if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');
  const current=await tx.productRatingThrottle.findUnique({where:{userId:actorId}});
  const reset=!current||now.getTime()-current.windowStartedAt.getTime()>=windowMs;
  if(!reset&&current.attempts>=limit)throw new Error('RATE_LIMITED');
  await tx.productRatingThrottle.upsert({where:{userId:actorId},create:{userId:actorId,attempts:1,windowStartedAt:now},update:reset?{attempts:1,windowStartedAt:now}:{attempts:{increment:1}}});
 });
}
