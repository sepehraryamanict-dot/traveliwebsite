import type {PrismaClient} from '@prisma/client';

/** Draft persistence targets only. Not evidence of public eligibility or attendance. */
export async function serviceReviewSchemaFixture(db:PrismaClient){
 const id=crypto.randomUUID();
 const user=await db.user.create({data:{id,name:'Service schema test',email:`${id}@example.test`}});
 const stay=await db.accommodation.create({data:{id,slug:id,definition:{},createdById:user.id}});
 const tour=await db.content.create({data:{id,kind:'tours',slug:id,title:'Draft fixture',body:'Fixture',createdById:user.id}});
 const experience=await db.narrative.create({data:{id,kind:'EXPERIENCE',slug:id,definition:{kind:'EXPERIENCE',locale:'fa',slug:id},createdById:user.id}});
 const insert=(target:{accommodationId?:string|null;contentId?:string|null;narrativeId?:string|null},score=4,body:string|null=null,userId=user.id)=>db.$queryRaw<{id:string;visibility:string;version:number}[]>`INSERT INTO "ServiceReview" (id,"userId","accommodationId","contentId","narrativeId",score,body,"updatedAt") VALUES (${crypto.randomUUID()},${userId},${target.accommodationId??null},${target.contentId??null},${target.narrativeId??null},${score},${body},CURRENT_TIMESTAMP AT TIME ZONE 'UTC') RETURNING id,visibility,version`;
 return {user,stay,tour,experience,insert};
}
