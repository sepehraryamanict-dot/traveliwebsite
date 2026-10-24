import {StorefrontHeader} from '../../../components/navigation/site-frame';
import {readPublicTaxonomy} from '../../../modules/products/infrastructure/public-taxonomy';
export const dynamic='force-dynamic';
export default async function TravelShopLayout({children}:{children:React.ReactNode}) {
 const categories=await readPublicTaxonomy('TRAVEL_SHOP');
 return <><StorefrontHeader storefront="TRAVEL_SHOP" categories={categories}/>{children}</>;
}
