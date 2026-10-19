import type {PrismaClient} from '@prisma/client';
import {photoActor,photoAudit,type PhotoTx} from '../../gallery/photo-locks';
import {canDownloadPhoto,type PhotoQuote} from '../../gallery/commerce-domain';
import type {OriginalStorage} from '../../gallery/original-storage';

export class PhotoDownloadRepository{
 constructor(private client:PrismaClient,private storage:OriginalStorage,private clock:()=>Date=()=>new Date()){}
 private async authorized(tx:PhotoTx,userId:string,id:string){
  await photoActor(tx,userId);const license=await tx.photoLicense.findFirst({where:{id,userId},include:{order:{include:{refund:true,originalMedia:true}}}});
  if(!license)throw new Error('NOT_FOUND');const quote=license.order.snapshot as unknown as PhotoQuote;
  if(!canDownloadPhoto({userActive:true,ownerMatches:true,licenseStatus:license.status,orderStatus:license.order.status,refundStatus:license.order.refund?.status??null,deliveryPolicy:quote.deliveryPolicy}))throw new Error('FORBIDDEN');return license;
 }
 async read(userId:string,id:string){
  const source=await this.client.$transaction(async tx=>{const license=await this.authorized(tx,userId,id);return {key:license.order.originalMedia.storageKey,mimeType:license.order.originalMedia.mimeType};});
  // Storage reads never hold owner/database locks; authorization is repeated before output.
  const media=await this.storage.read(source.key);const extensions:Record<string,string>={'image/svg+xml':'svg','image/jpeg':'jpg','image/png':'png'};
  if(media.mimeType!==source.mimeType||!extensions[media.mimeType]||media.body.length===0)throw new Error('INVALID_MEDIA');
  await this.client.$transaction(async tx=>{const license=await this.authorized(tx,userId,id);if(license.order.originalMedia.storageKey!==source.key||license.order.originalMedia.mimeType!==source.mimeType)throw new Error('CONFLICT');
   if(!license.firstDownloadedAt)await tx.photoLicense.update({where:{id},data:{firstDownloadedAt:this.clock()}});
   await photoAudit(tx,userId,'photo_license.downloaded',license.orderId,{licenseId:id,accessType:'PURCHASED_ORIGINAL'});
  });
  return {...media,filename:`traveli-${id.replace(/[^a-zA-Z0-9-]/g,'').slice(0,100)}.${extensions[media.mimeType]}`};
 }
}
