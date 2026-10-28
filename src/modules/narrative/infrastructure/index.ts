import {revalidatePath} from 'next/cache';
import {db} from '../../../lib/db';
import {NarrativeService} from '../application/service';
import {PrismaNarrativeRepository} from './repository';
import {narrativeMediaProvider} from '../media';
import {narrativePath} from '../domain/types';
import {invalidateDestinationConsumers} from '../../destinations/infrastructure';
export const narrativeRepository=new PrismaNarrativeRepository(db,narrativeMediaProvider);
export const narrativeService=new NarrativeService(narrativeRepository,async(item,previous)=>{
 const paths=['/fa','/fa/journeys','/fa/experiences','/fa/search','/sitemap.xml',item.publishedSlug?narrativePath(item.kind,item.publishedSlug):null,previous.publishedSlug?narrativePath(previous.kind,previous.publishedSlug):null];
 for(const path of new Set(paths))if(path)revalidatePath(path);
 await invalidateDestinationConsumers([]);
});
