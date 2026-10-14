import {db} from '../src/lib/db';
import {PhysicalCheckoutRepository} from '../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../src/modules/commerce/domain/checkout';
import {setTimeout as delay} from 'node:timers/promises';
// Only releases expired reservations. Does not calculate new orders or call providers.
const continuous=process.argv.includes('--watch');
try{do{const count=await new PhysicalCheckoutRepository(db,localCommercePolicy({currency:process.env.SETTLEMENT_CURRENCY})).expire();console.log(JSON.stringify({expiredOrders:count}));if(continuous)await delay(60000);}while(continuous);}
finally{await db.$disconnect();}
