import {db} from '../../../lib/db';
import {PrismaCommerceRepository} from './repository';
import {CommerceService} from '../application/service';
export const commerceRepository=new PrismaCommerceRepository(db);
export const commerceService=new CommerceService(commerceRepository);
