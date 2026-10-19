import {StorefrontHeader} from '../../../components/navigation/site-frame';
import {db} from '../../../lib/db';
export const dynamic='force-dynamic';
export default async function TravelShopLayout({children}:{children:React.ReactNode}) {
 const categories=await db.productCategory.findMany({where:{storefront:'TRAVEL_SHOP'},orderBy:[{sortOrder:'asc'},{name:'asc'}]});
 return <><StorefrontHeader storefront="TRAVEL_SHOP" categories={categories}/>{children}</>;
}
