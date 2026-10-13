import {publishedNarrativeCoverKey} from '../../../../../modules/narrative/infrastructure/cover';
import {narrativeMediaProvider} from '../../../../../modules/narrative/media';
import {apiError} from '../../../../../lib/http';
export async function GET(_request:Request,context:{params:Promise<{id:string}>}){
 try{const key=await publishedNarrativeCoverKey((await context.params).id);if(!key)return new Response(null,{status:404,headers:{'cache-control':'no-store'}});const media=await narrativeMediaProvider.read(key);return new Response(media.body,{headers:{'content-type':media.contentType,'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox"}});}catch(error){return apiError(error);}
}
