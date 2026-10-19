import {publishedCollectionCoverKey} from '../../../../../modules/collections/infrastructure/published';
import {catalogMediaProvider} from '../../../../../modules/products/media';
import {apiError} from '../../../../../lib/http';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 try{const {id}=await params;const key=await publishedCollectionCoverKey(id);if(!key)return new Response(null,{status:404,headers:{'cache-control':'no-store'}});const media=await catalogMediaProvider.read(key);return new Response(media.body,{headers:{'content-type':media.mimeType,'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'"}});}
 catch(error){return apiError(error);}
}
