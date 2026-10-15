import {db} from '../../lib/db';import {AccountRepository} from './repository';
export const accountRepository=new AccountRepository(db);
