import type {Prisma} from '@prisma/client';
/** One current publication predicate for gallery, Atlas, previews and new offers. */
export function publishedCatalogWhere():Prisma.GalleryItemWhereInput{return {
 catalogStatus:'Published',publishedAt:{not:null},category:{active:true},
 destinations:{some:{role:'PRIMARY',destination:{publishedAt:{not:null},publishedSlug:{not:null},publishedRevision:{state:'Published'}}}},
 ...(process.env.NODE_ENV==='production'?{isSample:false}:{}),
};}
export function discoverableGalleryWhere():Prisma.GalleryItemWhereInput{return {OR:[{catalogStatus:'LEGACY'},publishedCatalogWhere()]};}
