import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
import type {NarrativeDocument,NarrativeInput} from '../../src/modules/narrative/domain/types';
const repo=new PrismaNarrativeRepository(db);
afterAll(()=>db.$disconnect());
async function actor(){return (await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id;}
function input(slug:string,parents:string[]=[]):NarrativeInput{return {kind:parents.length?'EXPERIENCE':'JOURNEY',locale:'fa',slug,title:`عنوان ${slug}`,body:`PUBLIC_${slug}`,journeyIds:parents,links:[]};}
async function publish(row:NarrativeDocument,repository=repo){for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)row=await repository.mutate(await actor(),row.id,row.version,{kind:'move',next});return row;}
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

test('approved Experience visibility and links follow live parent snapshots, not new drafts',async()=>{
 const {readPublishedNarratives,readNarrativeLinks}=await import('../../src/modules/narrative/infrastructure/published');
 const {narrativeMediaProvider}=await import('../../src/modules/narrative/media');const repository=new PrismaNarrativeRepository(db,narrativeMediaProvider);
 const admin=await actor();let first=await publish(await repo.create(admin,input('visibility-first')));let second=await publish(await repo.create(admin,input('visibility-second')));
 const gallery=await db.galleryItem.findFirstOrThrow({where:{gallery:{entitlementCode:'gallery.public'}}});
 const media=await db.mediaAsset.create({data:{storageKey:'narrative-local/desert.svg',mimeType:'image/svg+xml',alt:'آزمون پوشش روایت',visibility:'public'}});
 let child=await repository.create(admin,{...input('visibility-child',[first.id,second.id]),coverMediaId:media.id,links:[{kind:'gallery',id:gallery.id}]});child=await publish(child,repository);
 const visible=async()=> (await readPublishedNarratives()).find(row=>row.id===child.id);
 expect(await visible()).toMatchObject({body:'PUBLIC_visibility-child',journeyIds:[first.id,second.id]});
 child=await repository.mutate(admin,child.id,child.version,{kind:'edit',input:{...input('visibility-child',[second.id]),body:'PRIVATE_NEW_BODY',links:[]}});
 expect(await visible()).toMatchObject({body:'PUBLIC_visibility-child',journeyIds:[first.id,second.id]});expect(await readNarrativeLinks((await visible())!.links)).toHaveLength(1);
 second=await repo.mutate(admin,second.id,second.version,{kind:'move',next:'Archived'});expect(await visible()).toBeDefined();
 first=await repo.mutate(admin,first.id,first.version,{kind:'move',next:'Archived'});expect(await visible()).toBeUndefined();
 first=await repo.mutate(admin,first.id,first.version,{kind:'move',next:'Draft'});await publish(first);expect(await visible()).toBeDefined();
 const privateGallery=await db.galleryItem.findFirstOrThrow({where:{gallery:{entitlementCode:{not:'gallery.public'}}}});
 await expect(repository.create(admin,{...input('forged-private'),links:[{kind:'gallery',id:privateGallery.id}]})).rejects.toThrow('INVALID_LINK');
 await db.mediaAsset.update({where:{id:media.id},data:{visibility:'private'}});await expect(repository.create(admin,{...input('private-cover'),coverMediaId:media.id})).rejects.toThrow('INVALID_MEDIA');
});
test('concurrent edits have one winner and parent withdrawal cannot leave a visible orphan',async()=>{
 const {readPublishedNarratives}=await import('../../src/modules/narrative/infrastructure/published');const admin=await actor();const original=await repo.create(admin,input('concurrent-edit'));
 const results=await Promise.allSettled(['first','second'].map(body=>repo.mutate(admin,original.id,original.version,{kind:'edit',input:{...input('concurrent-edit'),body}})));
 expect(results.filter(result=>result.status==='fulfilled')).toHaveLength(1);expect(results.filter(result=>result.status==='rejected')).toHaveLength(1);
 const parent=await publish(await repo.create(admin,input('race-parent')));let child=await repo.create(admin,input('race-child',[parent.id]));
 for(const next of ['Internal Review','Media Review','SEO Review'] as const)child=await repo.mutate(admin,child.id,child.version,{kind:'move',next});
 const race=await Promise.allSettled([repo.mutate(admin,child.id,child.version,{kind:'move',next:'Published'}),repo.mutate(admin,parent.id,parent.version,{kind:'move',next:'Archived'})]);
 expect(race[1].status).toBe('fulfilled');expect((await readPublishedNarratives()).some(row=>row.id===child.id)).toBe(false);
 if(race[0].status==='rejected')expect(String(race[0].reason)).toContain('UNPUBLISHED_PARENT');
});

test('published narratives join search and safe cover delivery; last parent archive removes child discovery',async()=>{
 const {LocalPublicSearchProvider}=await import('../../src/modules/search/local-provider');const {GET}=await import('../../src/app/api/narrative/[id]/media/route');const {narrativeMediaProvider}=await import('../../src/modules/narrative/media');
 const admin=await actor();const repository=new PrismaNarrativeRepository(db,narrativeMediaProvider);const asset=await db.mediaAsset.update({where:{storageKey:'narrative-local/desert.svg'},data:{visibility:'public'}});
 const parent=await publish(await repository.create(admin,{...input('discovery-parent'),coverMediaId:asset.id}),repository);const child=await publish(await repo.create(admin,input('discovery-child',[parent.id])));
 const provider=new LocalPublicSearchProvider();expect((await provider.documents()).find(row=>row.id===parent.id)).toMatchObject({kind:'journeys',href:'/fa/journeys/discovery-parent'});expect((await provider.documents()).find(row=>row.id===child.id)).toMatchObject({kind:'experiences',href:'/fa/experiences/discovery-child'});
 const request=new Request('http://localhost:3000/api/narrative/test/media');const media=await GET(request,{params:Promise.resolve({id:parent.id})});expect(media.status).toBe(200);expect(media.headers.get('content-type')).toBe('image/svg+xml');expect(await media.text()).toContain('<svg');
 expect((await GET(request,{params:Promise.resolve({id:'guessed-private'})})).status).toBe(404);
 await repository.mutate(admin,parent.id,parent.version,{kind:'move',next:'Archived'});
 expect((await provider.documents()).some(row=>row.id===parent.id||row.id===child.id)).toBe(false);expect((await GET(request,{params:Promise.resolve({id:parent.id})})).status).toBe(404);
});
