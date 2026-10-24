import {StorefrontHeader} from '../../../components/navigation/site-frame';
import {readPublicTaxonomy} from '../../../modules/products/infrastructure/public-taxonomy';
export const dynamic='force-dynamic';
export default async function JeweliLayout({children}:{children:React.ReactNode}) {
 const categories=await readPublicTaxonomy('JEWELI');
 return <><StorefrontHeader storefront="JEWELI" categories={categories}/>{children}</>;
}
