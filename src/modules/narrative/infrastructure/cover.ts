import {cache} from 'react';
import {db} from '../../../lib/db';
import {readPublishedNarratives} from './published';
import {narrativeMediaProvider} from '../media';
export const publishedNarrativeCoverKey=cache(async(id:string):Promise<string|null>=>{
 const item=(await readPublishedNarratives()).find(row=>row.id===id);if(!item?.coverMediaId)return null;
 const media=await db.mediaAsset.findFirst({where:{id:item.coverMediaId,visibility:'public'},select:{storageKey:true}});
 return media&&narrativeMediaProvider.supports(media.storageKey)?media.storageKey:null;
});
