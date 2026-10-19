import { db } from '../src/lib/db';
import { assertCollectionRouteAvailable } from '../src/modules/products/domain/route-compatibility';
try {
 const rows=await db.product.findMany({where:{storefront:'JEWELI',OR:[{slug:'collections'},{publishedSlug:'collections'}]},select:{id:true,slug:true,publishedSlug:true}});
 if(rows.length)console.error('Conflicting product IDs:',rows.map(row=>row.id).join(', '));
 assertCollectionRouteAvailable(rows); console.info('Collection route preflight: no conflicts.');
} catch { console.error('Collection route preflight failed; do not enable Collections routes.');process.exitCode=1; }
finally {await db.$disconnect();}
