import {randomUUID} from 'node:crypto';
import {mkdir,writeFile,unlink} from 'node:fs/promises';
import {dirname} from 'node:path';
import {db} from '../../../lib/db';
import {prepareNarrativeImage} from '../image-upload';
import {narrativeUploadPath} from '../media';
export async function saveNarrativeUpload(actorId:string,file:unknown,alt:unknown){
 const image=await prepareNarrativeImage(file,alt);const storageKey=`narrative-upload/${randomUUID()}.webp`;const path=narrativeUploadPath(storageKey);
 await mkdir(dirname(path),{recursive:true});await writeFile(path,image.body,{flag:'wx'});
 try{return await db.$transaction(async tx=>{const media=await tx.mediaAsset.create({data:{storageKey,mimeType:image.mimeType,alt:image.alt,visibility:'public'}});await tx.auditEvent.create({data:{actorId,action:'narrative.media.uploaded',resourceId:media.id}});return media.id;});}
 catch(error){await unlink(path).catch(()=>{});throw error;}
}
