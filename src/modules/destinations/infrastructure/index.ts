import {revalidatePath} from 'next/cache';
import {db} from '../../../lib/db';
import {DestinationService} from '../application/service';
import {GeographyService} from './geography';
export async function invalidateDestinationConsumers(_placeIds:string[]){void _placeIds;revalidatePath('/fa','layout');revalidatePath('/[locale]','layout');revalidatePath('/fa/destinations','layout');revalidatePath('/sitemap.xml');}
export const destinationService=new DestinationService(db,async paths=>{for(const path of paths)revalidatePath(path);await invalidateDestinationConsumers([]);});
export const geographyService=new GeographyService(db);
