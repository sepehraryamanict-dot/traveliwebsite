import {db} from '../../../lib/db';
import {PhysicalOperationsRepository} from './operations';
import {LocalRefundProvider} from './local-refund';
export const orderOperations=new PhysicalOperationsRepository(db);
export function localRefundProvider(){
 if(process.env.NODE_ENV==='production'||process.env.PAYMENT_PROVIDER!=='local')throw new Error('LOCAL_REFUND_DISABLED');
 return new LocalRefundProvider(process.env.AUTH_SECRET??'');
}
