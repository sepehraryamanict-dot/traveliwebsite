import {publishedCatalogWhere} from './catalog-eligibility';
import {db} from '../../lib/db';
import {hasEntitlement} from '../membership/infrastructure';
import {galleryAccessCodes,type GalleryAccess} from './discovery';
import {isGalleryCategory,type GalleryCategory} from './categories';
import {catalogReady} from './catalog-schema';
import {previewVariant} from './catalog-domain';
const legacySelect={id:true,title:true,publicPreview:true,protectedBody:true,gallery:{select:{entitlementCode:true}}} as const;
export async function galleryItems(userId:string|null,access?:GalleryAccess,category?:GalleryCategory){
 if(access!==undefined&&!Object.hasOwn(galleryAccessCodes,access))throw new Error('INVALID_GALLERY_ACCESS');
 if(category!==undefined&&!isGalleryCategory(category))throw new Error('INVALID_GALLERY_CATEGORY');
 const ready=await catalogReady();
 const items=await db.galleryItem.findMany({where:{...(ready?{catalogStatus:'LEGACY'}:{}),...(access?{gallery:{entitlementCode:galleryAccessCodes[access]}}:{}),...(category?{categorySlug:category}:{})},select:legacySelect});
 return Promise.all(items.map(async item=>{const base={id:item.id,title:item.title,publicPreview:item.publicPreview};if(!await hasEntitlement(userId,item.gallery.entitlementCode))return {...base,locked:true as const};return {...base,locked:false as const,body:item.protectedBody,mediaUrl:`/api/gallery/${encodeURIComponent(item.id)}/media`};}));
}
export async function protectedMediaKey(userId:string|null,id:string){
 if(await catalogReady()){
  const row=await db.galleryItem.findUniqueOrThrow({where:{id},include:{gallery:true,media:true,previewMedia:true,blurredMedia:true,lowResMedia:true}});
  if(row.catalogStatus!=='LEGACY'){
   if(!await db.galleryItem.count({where:{id,...publishedCatalogWhere()}}))throw new Error('FORBIDDEN');
   const access=(Object.keys(galleryAccessCodes) as GalleryAccess[]).find(key=>galleryAccessCodes[key]===row.gallery.entitlementCode);if(!access)throw new Error('FORBIDDEN');
   const variant=previewVariant(access,await hasEntitlement(userId,row.gallery.entitlementCode));const media=variant==='previewMediaId'?row.previewMedia:variant==='blurredMediaId'?row.blurredMedia:row.lowResMedia;
   if(!media||media.id===row.mediaId||media.storageKey===row.media.storageKey)throw new Error('FORBIDDEN');return media.storageKey;
  }
 }
 const item=await db.galleryItem.findUniqueOrThrow({where:{id},select:{gallery:{select:{entitlementCode:true}},media:{select:{storageKey:true}}}});
 if(!await hasEntitlement(userId,item.gallery.entitlementCode))throw new Error('FORBIDDEN');return item.media.storageKey;
}
export async function galleryItemWithoutOffer(userId:string|null,id:string){
 const ready=await catalogReady();
 const item=await db.galleryItem.findUnique({where:{id,...(ready?{catalogStatus:'LEGACY'}:{})},select:{...legacySelect,offer:{select:{id:true}}}});
 if(!item||item.offer)return null;const base={id:item.id,title:item.title,publicPreview:item.publicPreview};
 if(!await hasEntitlement(userId,item.gallery.entitlementCode))return {...base,locked:true as const};return {...base,locked:false as const,body:item.protectedBody,mediaUrl:`/api/gallery/${encodeURIComponent(item.id)}/media`};
}
