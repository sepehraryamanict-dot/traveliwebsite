import type {PrismaClient} from '@prisma/client';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {GeographyService} from './geography';
import {DestinationService} from '../application/service';
import {parsePlace} from '../domain/validation';
import {parseDestination} from '../domain/destination';
export async function seedDestinationPreview(database:PrismaClient):Promise<void>{
 if(process.env.NODE_ENV==='production')throw new Error('PREVIEW_ONLY');
 const actor=await database.user.findFirst({where:{deletedAt:null,roles:{some:{role:{in:['Admin','Super Admin']}}}},select:{id:true}});if(!actor)throw new Error('PREVIEW_ADMIN_REQUIRED');
 const fixtures=JSON.parse(await readFile(resolve('config/destination-preview-fixtures.json'),'utf8'));
 const geo=new GeographyService(database),destinations=new DestinationService(database);
 for(const input of fixtures.places){const value=parsePlace({...input,expectedVersion:0});const exists=await database.travelPlace.findUnique({where:{id:value.id}});if(exists){if(exists.kind!==value.kind||exists.countryId!==value.countryId||exists.parentId!==value.parentId)throw new Error('PREVIEW_IDENTITY_COLLISION');continue;}await geo.save(actor,value);}
 const concept=await database.mediaAsset.upsert({where:{storageKey:'destinations/concept-landscape'},create:{id:'destination-concept',storageKey:'destinations/concept-landscape',mimeType:'image/svg+xml',alt:'تصویر مفهومی تراولی؛ نمای مقصد واقعی نیست',visibility:'public'},update:{}});
 for(const input of fixtures.destinations){const value=parseDestination({...input,media:[{mediaId:concept.id,alt:'تصویر مفهومی تراولی؛ نمای واقعی مقصد نیست',attribution:'طرح مفهومی اصیل تراولی، نه عکس مقصد',rightsEvidence:'Original code-native project illustration, no embedded geographic metadata'}]});
  const existing=await database.destination.findUnique({where:{slug:value.slug},include:{publishedRevision:true}});
  if(existing){
   // Upgrade only an untouched, first-generation local sample. Version, author,
   // publication and draft equality protect every normal owner edit/republication.
   if(!existing.seedOnly||existing.createdById!==actor.id||existing.version!==4||existing.state!=='Published'||existing.publishedRevision?.version!==4)continue;
   const {geography:_geography,...snapshot}=existing.publishedRevision.definition as Record<string,unknown>;void _geography;
   const current=JSON.stringify(parseDestination(existing.definition));
   if(current!==JSON.stringify(parseDestination(snapshot))||current===JSON.stringify(value))continue;
   let updated=await destinations.edit(actor,existing.id,existing.version,value);
   for(const next of ['Internal Review','Approved','Published']as const)updated=await destinations.move(actor,updated.id,updated.version,next);
   await database.auditEvent.create({data:{actorId:actor.id,resourceId:updated.id,action:'destination.preview.upgraded',metadata:{fixtureVersion:fixtures.version,version:updated.version}}});
   continue;
  }
  if(value.kind==='CITY'&&await database.destination.findFirst({where:{publishedCityId:value.primaryPlaceId}}))continue;
  let row=await destinations.create(actor,value);await database.destination.update({where:{id:row.id},data:{seedOnly:true}});
  for(const next of ['Internal Review','Approved','Published']as const)row=await destinations.move(actor,row.id,row.version,next);
 }
}
