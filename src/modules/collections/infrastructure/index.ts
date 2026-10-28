import {revalidatePath} from 'next/cache';
import {db} from '../../../lib/db';
import {CollectionManagementService} from '../application/service';
import {PrismaCollectionRepository} from './repository';
export const collectionService=new CollectionManagementService(new PrismaCollectionRepository(db),async paths=>{for(const path of paths)revalidatePath(path);});
