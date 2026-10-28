import {afterAll,expect,test} from 'vitest';
import {Prisma} from '@prisma/client';
import {db} from '../../src/lib/db';
import {partnerFixture,partnerGoodsInput} from './partner-fixture';
import {PartnerUI,runPartnerCommand} from '../../src/modules/partners/infrastructure/ui';
import {PartnerPublication} from '../../src/modules/partners/infrastructure/publication';
afterAll(()=>db.$disconnect());
test('staff target selector uses real source fields and shows the immutable candidate rather than a later draft',async()=>{
 const f=await partnerFixture({...partnerGoodsInput,channels:['TRAVEL_SHOP']}),ui=new PartnerUI(db,{eliUserId:f.eli.userId});
 // Own the target instead of selecting another test's product outside the
 // intentionally bounded first100 choices. Persistence fixture, not a sale.
 const id='000-ui-'+crypto.randomUUID(),category=await db.productCategory.create({data:{id,slug:id,name:'دسته آزمون رابط',storefront:'TRAVEL_SHOP'}});
 const definition={sku:id,slug:id,storefront:'TRAVEL_SHOP',categoryId:id,categorySlug:id,categoryName:category.name,title:'کالای آزمون رابط',body:'Public fixture',specifications:[],priceMinor:'100',currency:'IRR',seedOnly:false};
 await db.product.create({data:{id,sku:id,slug:id,storefront:'TRAVEL_SHOP',categoryId:id,title:definition.title,body:definition.body,specifications:[],priceMinor:100n,currency:'IRR',state:'Published',createdById:f.admin.userId,revisions:{create:{id:id+'-r',version:1,state:'Published',definition,authorId:f.admin.userId}}}});
 const p=await db.product.update({where:{id},data:{publishedRevisionId:id+'-r',publishedSlug:id,publishedAt:new Date()}});
 await expect(ui.targets(f.owner)).rejects.toThrow('FORBIDDEN');const choices=await ui.targets(f.admin),source=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}});expect(choices).toContainEqual({kind:'PRODUCT',id:p.id,revisionId:source.id,title:p.title});
 let a=await f.service.submitApplication(f.owner,f.application.id,1,crypto.randomUUID());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',crypto.randomUUID());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',crypto.randomUUID());await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','تأیید',crypto.randomUUID());
 await new PartnerPublication(db,{eliUserId:f.eli.userId}).prepareListing(f.admin,a.partnerId,{kind:'PRODUCT',id:p.id,revisionId:source.id},0,crypto.randomUUID());expect((await ui.supply(f.eli,a.partnerId))[0]).toMatchObject({targetId:p.id,candidate:source.definition});
});
test('private UI reader scopes every detail and staff queue; configured Eli does not require Admin role',async()=>{const f=await partnerFixture(),ui=new PartnerUI(db,{eliUserId:f.eli.userId});await expect(ui.detail(f.other,f.application.id)).rejects.toThrow('NOT_FOUND');await expect(ui.queue(f.owner,1)).rejects.toThrow('FORBIDDEN');expect((await ui.detail(f.owner,f.application.id)).application.id).toBe(f.application.id);expect((await ui.queue(f.eli,1)).items.some(x=>x.id===f.application.id)).toBe(false);await f.service.submitApplication(f.owner,f.application.id,1,crypto.randomUUID());expect((await ui.queue(f.eli,1)).items.some(x=>x.id===f.application.id)).toBe(true);});
test('UI commands take ownership from actor, preserve version conflicts and prevent generic Admin final approval',async()=>{const f=await partnerFixture();const options={client:db,eliUserId:f.eli.userId};const form=(intent:string,version:number)=>{const d=new FormData();for(const [k,v]of Object.entries({intent,id:f.application.id,version:String(version),requestKey:crypto.randomUUID(),reason:'بررسی'}))d.set(k,v);return d;};
 await expect(runPartnerCommand(f.other,form('submit',1),options)).rejects.toThrow('NOT_FOUND');
 await runPartnerCommand(f.owner,form('submit',1),options);await expect(runPartnerCommand(f.owner,form('submit',1),options)).rejects.toThrow('CONFLICT');
 await runPartnerCommand(f.admin,form('start',2),options);await runPartnerCommand(f.admin,form('ready',3),options);
 await expect(runPartnerCommand(f.admin,form('approve',4),options)).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await expect(runPartnerCommand(f.eli,form('approve',4),{client:db})).rejects.toThrow();
 await runPartnerCommand(f.eli,form('approve',4),options);expect((await db.partnerSubmission.findUniqueOrThrow({where:{id:f.application.id}})).state).toBe('APPROVED');
});
test('UI draft retry is idempotent and never accepts forged ownership',async()=>{const f=await partnerFixture();const d=new FormData();for(const [k,v]of Object.entries(partnerGoodsInput)){if(k==='goods')for(const [g,x]of Object.entries(v))d.set(g,String(x));else if(Array.isArray(v))for(const x of v)d.append(k,x);else d.set(k,String(v));}d.set('intent','save');d.set('version','0');d.set('requestKey',crypto.randomUUID());const options={client:db};const a=await runPartnerCommand(f.owner,d,options),b=await runPartnerCommand(f.owner,d,options);expect(a.id).toBe(b.id);expect(a.version).toBe(1);d.set('ownerId',f.other.userId);await expect(runPartnerCommand(f.owner,d,options)).rejects.toThrow();});
test('failed form commands are rate limited durably and audit attempts never copy private payloads',async()=>{const f=await partnerFixture();for(let i=0;i<30;i++){const d=new FormData();for(const [k,v] of Object.entries({intent:'start',id:f.application.id,version:'1',requestKey:crypto.randomUUID(),reason:'private-should-not-be-logged'}))d.set(k,v);await expect(runPartnerCommand(f.owner,d,{client:db})).rejects.toThrow('FORBIDDEN');}const d=new FormData();for(const [k,v]of Object.entries({intent:'start',id:f.application.id,version:'1',requestKey:crypto.randomUUID(),reason:'private'}))d.set(k,v);await expect(runPartnerCommand(f.owner,d,{client:db})).rejects.toThrow('RATE_LIMITED');const events=await db.auditEvent.findMany({where:{actorId:f.owner.userId,action:'partners.form.attempt'}});expect(events).toHaveLength(30);expect(JSON.stringify(events)).not.toContain('private-should-not-be-logged');expect((await db.partnerSubmission.findUniqueOrThrow({where:{id:f.application.id}})).state).toBe('DRAFT');});

test('staff can reach target101 and older supply via bounded pages, search and exact lookup',async()=>{
 const f=await partnerFixture({...partnerGoodsInput,channels:['TRAVEL_SHOP']}),ui=new PartnerUI(db,{eliUserId:f.eli.userId}),prefix='z-paging-'+crypto.randomUUID();
 let a=await f.service.submitApplication(f.owner,f.application.id,1,crypto.randomUUID());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',crypto.randomUUID());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',crypto.randomUUID());await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','تأیید',crypto.randomUUID());
 const profile=await db.partnerProfileRevision.findFirstOrThrow({where:{partnerId:a.partnerId}}),category=await db.productCategory.create({data:{id:prefix,slug:prefix,name:'Paging fixture',storefront:'TRAVEL_SHOP'}});
 const ids=Array.from({length:101},(_,i)=>prefix+'-'+String(i).padStart(3,'0'));
 await db.product.createMany({data:ids.map(id=>({id,sku:id,slug:id,title:id,body:'fixture',specifications:[],priceMinor:100n,currency:'IRR',storefront:'TRAVEL_SHOP' as const,categoryId:category.id,state:'Published' as const,createdById:f.admin.userId}))});
 await db.productRevision.createMany({data:ids.map(id=>({id:id+'-r',productId:id,version:1,state:'Published' as const,authorId:f.admin.userId,definition:{title:id}}))});
 await db.$executeRaw(Prisma.sql`INSERT INTO "PartnerListing" (id,kind,"productId",version,"updatedAt") SELECT id||'-l','PRODUCT',id,1,TIMESTAMP '2026-01-01' FROM unnest(ARRAY[${Prisma.join(ids)}]::text[]) AS t(id)`);
 await db.$executeRaw(Prisma.sql`INSERT INTO "PartnerListingRevision" (id,"listingId",version,"partnerId","profileRevisionId",channel,"sourceProductRevisionId","productRevisionId","publicSnapshot","actorId") SELECT id||'-lr',id||'-l',1,${a.partnerId},${profile.id},'TRAVEL_SHOP',id||'-r',id||'-r','{}'::jsonb,${f.admin.userId} FROM unnest(ARRAY[${Prisma.join(ids)}]::text[]) AS t(id)`);
 await db.$executeRaw`UPDATE "PartnerListing" SET "currentRevisionId"=id||'r' WHERE "productId" LIKE ${prefix+'%'} AND "currentRevisionId" IS NULL`;
 expect(await ui.targets(f.admin,{page:2,search:prefix})).toEqual([{kind:'PRODUCT',id:ids[100],revisionId:ids[100]+'-r',title:ids[100]}]);
 expect(await ui.targets(f.eli,{exact:[{kind:'PRODUCT',id:ids[100]}]})).toEqual([{kind:'PRODUCT',id:ids[100],revisionId:ids[100]+'-r',title:ids[100]}]);
 expect(await ui.supply(f.admin,a.partnerId,2)).toHaveLength(1);
 expect((await ui.supply(f.admin,a.partnerId,2))[0].targetId).toBe(ids[100]);
 await expect(ui.targets(f.owner,{exact:[{kind:'PRODUCT',id:ids[100]}]})).rejects.toThrow('FORBIDDEN');
});
