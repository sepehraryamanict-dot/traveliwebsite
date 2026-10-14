import {db} from '../src/lib/db';
import {PhysicalCheckoutRepository} from '../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../src/modules/commerce/domain/checkout';
// Only releases expired reservations. Does not calculate new orders or call providers.
try{const count=await new PhysicalCheckoutRepository(db,localCommercePolicy({currency:process.env.SETTLEMENT_CURRENCY})).expire();console.log(JSON.stringify({expiredOrders:count}));}
finally{await db.$disconnect();}
