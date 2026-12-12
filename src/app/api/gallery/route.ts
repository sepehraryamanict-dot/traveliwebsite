import {viewerId} from '../../../lib/auth/viewer';
import {galleryItems} from '../../../modules/gallery/service';
import {catalogSearch} from '../../../modules/gallery/catalog-reader';
import {catalogReady} from '../../../modules/gallery/catalog-schema';
import {catalogQuery} from '../../../modules/gallery/catalog-domain';
import {apiError} from '../../../lib/http';
export async function GET(request:Request){try{const userId=await viewerId();const params=new URL(request.url).searchParams;const query:Record<string,string|string[]|undefined>={};for(const key of params.keys())query[key]=params.getAll(key).length>1?params.getAll(key):params.get(key)!;
 if(params.get('catalog')==='1'){if(!await catalogReady())return Response.json({error:'CATALOG_NOT_READY'},{status:503,headers:{'cache-control':'private, no-store'}});const parsed=catalogQuery(query);if(parsed.invalid)return Response.json({error:'INVALID_FILTER'},{status:400,headers:{'cache-control':'private, no-store'}});return Response.json(await catalogSearch(userId,parsed),{headers:{'cache-control':'private, no-store'}});}
 return Response.json(await galleryItems(userId),{headers:{'cache-control':'private, no-store'}});
 }catch(error){return apiError(error);}}
