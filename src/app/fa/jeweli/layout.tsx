import {StorefrontHeader} from '../../../components/navigation/site-frame';
import {db} from '../../../lib/db';
export const dynamic='force-dynamic';
export default async function JeweliLayout({children}:{children:React.ReactNode}) {
 const categories=await db.productCategory.findMany({where:{storefront:'JEWELI'},orderBy:[{sortOrder:'asc'},{name:'asc'}]});
 return <><StorefrontHeader storefront="JEWELI" categories={categories}/>{children}</>;
}
