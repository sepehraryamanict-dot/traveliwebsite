import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {DestinationService} from '../../src/modules/destinations/application/service';
import {readPublishedDestination} from '../../src/modules/destinations/infrastructure/published';
import {GET} from '../../src/app/api/destinations/[id]/media/[mediaId]/route';
afterAll(()=>db.$disconnect());
test('public media checks both current destination publication and current asset visibility',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id};const p='media-'+crypto.randomUUID(),geo=new GeographyService(db),service=new DestinationService(db);await geo.save(actor,{id:p,slug:p,kind:'COUNTRY',countryId:p,name:'QA',sourceReference:'QA',expectedVersion:0});await geo.save(actor,{id:p+'-city',slug:p+'-city',kind:'CITY',countryId:p,parentId:p,name:'QA',sourceReference:'QA',expectedVersion:0});
 const media=await db.mediaAsset.create({data:{storageKey:p,mimeType:'image/svg+xml',alt:'QA',visibility:'public'}});const base={title:'QA',slug:p,kind:'CITY',primaryPlaceId:p+'-city',introduction:'QA',body:'QA',sourceDescription:'QA',checkedDate:'2026-10-20',locationMode:'HIDDEN',media:[{mediaId:media.id,alt:'QA',attribution:'QA',rightsEvidence:'QA'}]};await expect(service.create(actor,base)).rejects.toThrow('UNVERIFIED_DESTINATION_MEDIA');
 const asset=await db.mediaAsset.upsert({where:{storageKey:'destinations/concept-landscape'},create:{storageKey:'destinations/concept-landscape',mimeType:'image/svg+xml',alt:'Concept',visibility:'public'},update:{}});
 let row=await service.create(actor,{...base,media:[{...base.media[0],mediaId:asset.id}]});const request=()=>GET(new Request('http://localhost/media'),{params:Promise.resolve({id:row.id,mediaId:asset.id})});expect((await request()).status).toBe(404);
 for(const next of ['Internal Review','Approved','Published']as const)row=await service.move(actor,row.id,row.version,next);
 expect((await request()).status).toBe(200);expect((await readPublishedDestination(p,db))?.media).toHaveLength(1);
 // Archive revokes this destination's access without touching the shared concept asset.
 await service.move(actor,row.id,row.version,'Archived');expect((await request()).status).toBe(404);
 const privateAsset=await db.mediaAsset.create({data:{storageKey:p+'-private',mimeType:'image/svg+xml',alt:'Private',visibility:'private'}});await expect(service.create(actor,{...base,slug:p+'-private',media:[{...base.media[0],mediaId:privateAsset.id}]})).rejects.toThrow('UNVERIFIED_DESTINATION_MEDIA');
});
