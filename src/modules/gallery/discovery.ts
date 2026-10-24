export const galleryAccessCodes={public:'gallery.public',vip:'gallery.vip',exclusive:'gallery.exclusive'} as const;
export type GalleryAccess=keyof typeof galleryAccessCodes;
export const galleryAccessLabels:Record<GalleryAccess,string>={public:'عکس‌های عمومی',vip:'عکس‌های VIP',exclusive:'عکس‌های اختصاصی'};
export function parseGalleryQuery(input:Record<string,string|string[]|undefined>):{access?:GalleryAccess;invalid:boolean}{
 if(input.access===undefined)return {invalid:false};
 if(typeof input.access!=='string'||!Object.hasOwn(galleryAccessCodes,input.access))return {invalid:true};
 return {access:input.access as GalleryAccess,invalid:false};
}
