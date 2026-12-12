import {publishedNarrativeMediaKey} from '../../../../../../modules/narrative/infrastructure/cover';
import {narrativeMediaProvider} from '../../../../../../modules/narrative/media';
import {apiError} from '../../../../../../lib/http';
export async function GET(_request:Request,{params}:{params:Promise<{id:string;mediaId:string}>}){
 try{const {id,mediaId}=await params;const key=await publishedNarrativeMediaKey(id,mediaId);if(!key)return new Response(null,{status:404,headers:{'cache-control':'no-store'}});const media=await narrativeMediaProvider.read(key);return new Response(media.body,{headers:{'content-type':media.contentType,'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox"}});}
 catch(error){if(error instanceof Error&&error.message==='MEDIA_NOT_FOUND')return new Response(null,{status:404,headers:{'cache-control':'no-store'}});return apiError(error);}
}
