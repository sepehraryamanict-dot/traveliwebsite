import {StorefrontHeader} from '../../../components/navigation/site-frame';
import {readPublicTaxonomy} from '../../../modules/products/infrastructure/public-taxonomy';
import {JeweliAppearance} from '../../../components/jeweli/jeweli-appearance';
import './jeweli.css';
export const dynamic='force-dynamic';
export default async function JeweliLayout({children}:{children:React.ReactNode}) {
 const categories=await readPublicTaxonomy('JEWELI');
 return <JeweliAppearance><StorefrontHeader storefront="JEWELI" categories={categories}/>{children}</JeweliAppearance>;
}
