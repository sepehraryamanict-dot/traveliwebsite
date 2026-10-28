import {Prisma,type PrismaClient} from '@prisma/client';
import {narrativeInput} from '../../narrative/domain/validation';
type Client=Pick<PrismaClient,'narrative'|'$queryRaw'>;
export async function readTourExperienceLinks(ids:string[],client:Client){
 if(!ids.length)return [];
 const rows=await client.narrative.findMany({where:{locale:'fa',publishedRevisionId:{not:null},publishedAt:{not:null},publishedSlug:{not:null}},select:{id:true,kind:true,publishedSlug:true,publishedRevision:{select:{state:true,definition:true}}}});
 const approved=rows.flatMap(row=>{const parsed=narrativeInput.safeParse(row.publishedRevision?.definition);return parsed.success&&row.publishedRevision?.state==='Published'&&parsed.data.kind===row.kind&&parsed.data.slug===row.publishedSlug?[{...parsed.data,id:row.id}]:[];});
 const parents=new Set(approved.filter(x=>x.kind==='JOURNEY').map(x=>x.id));
 return approved.filter(x=>ids.includes(x.id)&&x.kind==='EXPERIENCE'&&x.journeyIds.some(id=>parents.has(id))).map(x=>({id:x.id,title:x.title,href:'/fa/experiences/'+x.slug}));
}
export async function validateTourExperiences(client:Client,ids:string[]){
 // Lock linked records and their parents in the same transaction as publication.
 const rows=await client.narrative.findMany({where:{id:{in:ids}},select:{publishedRevision:{select:{definition:true}}}});
 const parentIds=rows.flatMap(x=>{const d=narrativeInput.safeParse(x.publishedRevision?.definition);return d.success?d.data.journeyIds:[];});
 const locks=[...new Set([...ids,...parentIds])].sort();
 if(locks.length)await client.$queryRaw(Prisma.sql`SELECT id FROM "Narrative" WHERE id IN (${Prisma.join(locks)}) ORDER BY id FOR UPDATE`);
 // A concurrent republish may have replaced parents while this transaction waited.
 // Abort rather than validate a parent which was never included in the lock set.
 const lockedRows=await client.narrative.findMany({where:{id:{in:ids}},select:{publishedRevision:{select:{definition:true}}}});
 const lockedIds=new Set(locks);
 for(const row of lockedRows){const current=narrativeInput.safeParse(row.publishedRevision?.definition);if(current.success&&current.data.journeyIds.some(id=>!lockedIds.has(id)))throw new Error('CONFLICT');}
 const found=await readTourExperienceLinks(ids,client);
 if(found.length!==ids.length)throw new Error('INVALID_TOUR_EXPERIENCE');
}
