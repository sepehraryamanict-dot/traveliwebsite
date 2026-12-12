import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {publishedPhoto,PhotoOffersRepository} from '../../src/modules/gallery/photo-offers';
import {LocalOriginalStorage} from '../../src/modules/gallery/original-storage';
const storage=new LocalOriginalStorage();const offers=new PhotoOffersRepository(db,storage,'IRR');let sequence=0;
afterAll(()=>db.$disconnect());
async function fixture(tier='public'){
 const prefix=`photo-publication-${Date.now()}-${++sequence}`;
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 const user=await db.user.create({data:{id:`${prefix}-member`,name:'مسافر',email:`${prefix}@example.test`}});
 const item=await db.galleryItem.create({data:{id:prefix,galleryId:tier,title:'پیش‌نمایش عکس',publicPreview:'PUBLIC_PHOTO_PREVIEW',protectedBody:'PRIVATE_MEMBERSHIP_BODY',mediaId:`media-${tier}`}});
 const media=await offers.registerOriginal(admin.id,storage.candidates()[0].key);
 const definition={title:'مجوز نمونهٔ منتشرشدنی',description:'نسخهٔ آزمایشی عکس برای آزمون.',licenseName:'مجوز غیرانحصاری نمونه',licenseVersion:'development-v1',terms:'این مجوز فقط به فایل نمونهٔ محلی مربوط است و حق استفاده از تصویر واقعی را منتقل نمی‌کند.',originalMediaId:media.id,currency:'IRR',priceMinor:'1000000'};
 return {admin,user,item,media,definition};
}
const move=(expectedVersion:number,next:string)=>({expectedVersion,next,reason:'Photo publication acceptance'});
test('photo publication requires fresh Admin and a separately allowlisted private original',async()=>{
 const f=await fixture();await expect(offers.registerOriginal(f.user.id,storage.candidates()[0].key)).rejects.toThrow('FORBIDDEN');
 await expect(offers.create(f.user.id,f.item.id,f.definition)).rejects.toThrow('FORBIDDEN');
 await expect(offers.registerOriginal(f.admin.id,'../protected/vip')).rejects.toThrow('INVALID_MEDIA');
 await expect(offers.create(f.admin.id,f.item.id,{...f.definition,originalMediaId:'media-public'})).rejects.toThrow('INVALID_MEDIA');
 await expect(offers.create(f.admin.id,f.item.id,{...f.definition,currency:'USD'})).rejects.toThrow('CURRENCY_MISMATCH');
 const created=await offers.create(f.admin.id,f.item.id,f.definition);expect(created).toMatchObject({state:'Draft',version:1});
 await expect(offers.adminRead(f.user.id,created.id)).rejects.toThrow('FORBIDDEN');expect(await offers.publicDetail(f.item.id)).toBeNull();
});
test('photo drafts preserve published terms, permit explicit withdrawal and retain immutable revisions',async()=>{
 const f=await fixture();let photo=await offers.create(f.admin.id,f.item.id,f.definition);
 await expect(offers.move(f.admin.id,photo.id,move(photo.version,'Published'))).rejects.toThrow('INVALID_TRANSITION');
 photo=await offers.move(f.admin.id,photo.id,move(photo.version,'Review'));photo=await offers.move(f.admin.id,photo.id,move(photo.version,'Published'));
 expect(await offers.publicDetail(f.item.id)).toMatchObject({title:f.definition.title,priceMinor:'1000000'});
 const publishedId=photo.publishedRevisionId;photo=await offers.edit(f.admin.id,photo.id,photo.version,{...f.definition,title:'PRIVATE_DRAFT_TITLE',terms:'PRIVATE_DRAFT_TERMS for future publication only',priceMinor:'2000000'});
 expect(photo.state).toBe('Draft');expect(photo.publishedRevisionId).toBe(publishedId);expect(await offers.publicDetail(f.item.id)).toMatchObject({title:f.definition.title,priceMinor:'1000000'});
 const projection=JSON.stringify(await offers.publicList());for(const secret of ['PRIVATE_DRAFT_TITLE','PRIVATE_DRAFT_TERMS','PRIVATE_MEMBERSHIP_BODY',f.media.id,storage.candidates()[0].key])expect(projection).not.toContain(secret);
 await expect(offers.move(f.admin.id,photo.id,move(photo.version,'Archived'))).rejects.toThrow('INVALID_TRANSITION');
 await expect(db.photoOfferRevision.update({where:{id:publishedId!},data:{definition:{title:'rewrite'}}})).rejects.toThrow(/append.only/);
 photo=await offers.move(f.admin.id,photo.id,move(photo.version,'Unpublished'));expect(await offers.publicDetail(f.item.id)).toBeNull();
 photo=await offers.move(f.admin.id,photo.id,move(photo.version,'Archived'));await expect(offers.edit(f.admin.id,photo.id,photo.version,f.definition)).rejects.toThrow('INVALID_TRANSITION');
 expect(await db.photoOfferRevision.count({where:{offerId:photo.id}})).toBe(6);
});
test('photo publication CAS, source scope and published-revision FK reject races and cross-offer pointers',async()=>{
 const f=await fixture();const photo=await offers.create(f.admin.id,f.item.id,f.definition);
 const results=await Promise.allSettled([offers.edit(f.admin.id,photo.id,1,{...f.definition,title:'First edit'}),offers.edit(f.admin.id,photo.id,1,{...f.definition,title:'Second edit'})]);
 expect(results.filter(result=>result.status==='fulfilled')).toHaveLength(1);expect(results.find(result=>result.status==='rejected')).toMatchObject({reason:new Error('CONFLICT')});
 const other=await fixture();const otherPhoto=await offers.create(other.admin.id,other.item.id,other.definition);const otherRevision=await db.photoOfferRevision.findFirstOrThrow({where:{offerId:otherPhoto.id}});
 await expect(db.photoOffer.update({where:{id:photo.id},data:{publishedRevisionId:otherRevision.id}})).rejects.toThrow();
 const exclusive=await fixture('exclusive');await expect(offers.create(exclusive.admin.id,exclusive.item.id,exclusive.definition)).rejects.toThrow('NOT_SELLABLE');
});
test('role removal is checked again inside the photo mutation transaction',async()=>{
 const f=await fixture();const id=`photo-revoked-${Date.now()}`;const editor=await db.user.create({data:{id,name:'مدیر موقت',email:`${id}@example.test`,roles:{create:{role:'Admin'}}}});
 const photo=await offers.create(editor.id,f.item.id,f.definition);await db.roleAssignment.deleteMany({where:{userId:editor.id}});
 await expect(offers.move(editor.id,photo.id,move(photo.version,'Review'))).rejects.toThrow('FORBIDDEN');expect((await db.photoOffer.findUniqueOrThrow({where:{id:photo.id}})).version).toBe(1);
});

test('a published sample cannot bypass production catalog exclusion through offers or checkout',async()=>{
 const f=await fixture();let offer=await offers.create(f.admin.id,f.item.id,f.definition);
 offer=await offers.move(f.admin.id,offer.id,move(offer.version,'Review'));offer=await offers.move(f.admin.id,offer.id,move(offer.version,'Published'));
 const category=await db.photoCategory.create({data:{code:f.item.id,slug:f.item.id,name:'Production sample exclusion'}});
 const destination=await db.destination.create({data:{slug:f.item.id,kind:'ATTRACTION',definition:{},createdById:f.admin.id}});
 const revision=await db.destinationRevision.create({data:{destinationId:destination.id,version:1,state:'Published',definition:{},authorId:f.admin.id}});
 await db.destination.update({where:{id:destination.id},data:{publishedRevisionId:revision.id,publishedAt:new Date(),publishedSlug:f.item.id}});
 await db.galleryItem.update({where:{id:f.item.id},data:{catalogStatus:'Published',publishedAt:new Date(),categoryId:category.id,isSample:true,destinations:{create:{destinationId:destination.id,role:'PRIMARY'}}}});
 expect(await offers.publicDetail(f.item.id)).not.toBeNull();
 vi.stubEnv('NODE_ENV','production');
 try{expect(await offers.publicDetail(f.item.id)).toBeNull();await expect(db.$transaction(tx=>publishedPhoto(tx,offer.id))).rejects.toThrow('NOT_SELLABLE');}
 finally{vi.unstubAllEnvs();}
});
