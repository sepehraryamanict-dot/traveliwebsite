import {StorefrontHeader} from '../../../components/navigation/site-frame';
import {readPublicTaxonomy} from '../../../modules/products/infrastructure/public-taxonomy';
export default async function ComparisonLayout({children}:{children:React.ReactNode}){
 const categories=await readPublicTaxonomy('TRAVEL_SHOP');
 return <><StorefrontHeader storefront="TRAVEL_SHOP" categories={categories}/>{children}</>;
}
