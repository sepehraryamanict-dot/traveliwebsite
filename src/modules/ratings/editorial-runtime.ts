import 'server-only';
import {db} from '../../lib/db';
import {EditorialRepository} from './infrastructure/editorial-repository';
export const editorialRepository=new EditorialRepository(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});
