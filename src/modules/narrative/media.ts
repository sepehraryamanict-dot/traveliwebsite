import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
export type NarrativeMedia={body:string|Uint8Array<ArrayBuffer>;contentType:string};
export interface NarrativeMediaProvider {supports(storageKey:string):boolean;read(storageKey:string):Promise<NarrativeMedia>}
const localCover='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"><rect width="1200" height="700" fill="#ffffff"/><circle cx="900" cy="190" r="80" fill="#fbc448"/><path d="M0 500 Q300 300 600 490 T1200 400V700H0Z" fill="#5ee6ed"/><path d="M0 600 Q400 430 800 600 T1200 520V700H0Z" fill="#f579d8"/><path d="M450 700 Q400 600 600 520" stroke="#173042" stroke-width="12" fill="none"/></svg>';
const uploadPattern=/^narrative-upload\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.webp$/;
export function narrativeUploadPath(key:string){const match=uploadPattern.exec(key);if(!match)throw new Error('MEDIA_NOT_FOUND');return join(process.cwd(),'.local','narrative-media',`${match[1]}.webp`);}
export const narrativeMediaProvider:NarrativeMediaProvider={supports:key=>key==='narrative-local/desert.svg'||uploadPattern.test(key),async read(key){if(!this.supports(key))throw new Error('MEDIA_NOT_FOUND');if(key==='narrative-local/desert.svg')return {body:localCover,contentType:'image/svg+xml'};try{return {body:Uint8Array.from(await readFile(narrativeUploadPath(key))),contentType:'image/webp'};}catch{throw new Error('MEDIA_NOT_FOUND');}}};
