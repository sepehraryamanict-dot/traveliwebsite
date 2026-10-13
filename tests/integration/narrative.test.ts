import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
import type {NarrativeDocument,NarrativeInput} from '../../src/modules/narrative/domain/types';
const repo=new PrismaNarrativeRepository(db);
afterAll(()=>db.$disconnect());
async function actor(){return (await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id;}
function input(slug:string,parents:string[]=[]):NarrativeInput{return {kind:parents.length?'EXPERIENCE':'JOURNEY',locale:'fa',slug,title:`عنوان ${slug}`,body:`PUBLIC_${slug}`,journeyIds:parents,links:[]};}
async function publish(row:NarrativeDocument){for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)row=await repo.mutate(await actor(),row.id,row.version,{kind:'move',next});return row;}
test('narrative revisions, identity and owned publication pointers are durable and immutable',async()=>{
 const admin=await actor();let row=await repo.create(admin,input('native-journey'));
 expect(await db.auditEvent.count({where:{resourceId:row.id,action:'narrative.created'}})).toBe(1);
 row=await publish(row);expect(row.publishedSlug).toBe('native-journey');
 const saved=await db.narrative.findUniqueOrThrow({where:{id:row.id}});expect(saved.publishedRevisionId).not.toBeNull();
 expect(await db.narrativeRevision.count({where:{narrativeId:row.id}})).toBe(5);
 await expect(db.narrativeRevision.update({where:{id:saved.publishedRevisionId!},data:{state:'Draft'}})).rejects.toThrow();
 await expect(db.narrative.update({where:{id:row.id},data:{kind:'EXPERIENCE'}})).rejects.toThrow();
 const other=await publish(await repo.create(admin,input('native-other')));
 const otherSaved=await db.narrative.findUniqueOrThrow({where:{id:other.id}});
 await expect(db.narrative.update({where:{id:row.id},data:{publishedRevisionId:otherSaved.publishedRevisionId}})).rejects.toThrow();
 const edit={...input('native-journey'),title:'PRIVATE_TITLE',body:'PRIVATE_BODY'};
 const edited=await repo.mutate(admin,row.id,row.version,{kind:'edit',input:edit});expect(edited.state).toBe('Draft');
 await expect(repo.mutate(admin,row.id,row.version,{kind:'edit',input:edit})).rejects.toThrow('CONFLICT');
 const pointer=await db.narrative.findUniqueOrThrow({where:{id:row.id},include:{publishedRevision:true}});expect(JSON.stringify(pointer.publishedRevision?.definition)).not.toContain('PRIVATE');
 await repo.mutate(admin,row.id,edited.version,{kind:'move',next:'Archived'});expect((await repo.get(row.id)).publishedAt).toBeNull();
});
test('Experience requires a real Journey and publication requires a live parent snapshot',async()=>{
 const admin=await actor();await expect(repo.create(admin,input('orphan',['missing']))).rejects.toThrow('INVALID_PARENT');
 const parent=await repo.create(admin,input('parent-draft'));let child=await repo.create(admin,input('dependent',[parent.id]));
 for(const next of ['Internal Review','Media Review','SEO Review'] as const)child=await repo.mutate(admin,child.id,child.version,{kind:'move',next});
 await expect(repo.mutate(admin,child.id,child.version,{kind:'move',next:'Published'})).rejects.toThrow('UNPUBLISHED_PARENT');
 await publish(parent);child=await repo.mutate(admin,child.id,child.version,{kind:'move',next:'Published'});expect(child.publishedAt).not.toBeNull();
 await expect(repo.create(admin,input('wrong-parent',[child.id]))).rejects.toThrow('INVALID_PARENT');
 await expect(repo.create(admin,{...input('bad-media'),coverMediaId:'missing'})).rejects.toThrow('INVALID_MEDIA');
 await expect(repo.create(admin,{...input('bad-target'),links:[{kind:'news',id:'missing'}]})).rejects.toThrow('INVALID_LINK');
 await expect(repo.create(admin,input('parent-draft'))).rejects.toThrow('DUPLICATE_NARRATIVE');
});
