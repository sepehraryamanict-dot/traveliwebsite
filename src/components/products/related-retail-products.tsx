import Link from 'next/link';
import {db} from '../../lib/db';
import {projectPublishedProduct} from '../../modules/products/infrastructure/published';
import {storefrontPaths,type PublicProduct} from '../../modules/products/domain/types';
export async function RelatedRetailProducts({product}:{product:PublicProduct}){
 if(product.storefront==='JEWELI')return null;
 let related:PublicProduct[]=[];
 try{const rows=await db.product.findMany({where:{id:{not:product.id},storefront:product.storefront,state:{not:'Archived'},publishedRevisionId:{not:null},publishedRevision:{is:{definition:{path:['categoryId'],equals:product.categoryId}}}},include:{publishedRevision:true},orderBy:[{publishedAt:'desc'},{id:'asc'}],take:4});related=rows.flatMap(r=>{const p=projectPublishedProduct(r);return p&&!(process.env.NODE_ENV==='production'&&p.seedOnly)?[p]:[];});}catch{return null;}
 if(!related.length)return null;
 return <section className="surface-card mt-10 p-7"><h2 className="text-2xl font-bold">گزینه‌های دیگر همین دسته</h2><p className="mt-3 leading-8 text-muted">محصولات منتشرشدهٔ هم‌دسته؛ این فهرست رتبه‌بندی کیفیت یا توصیهٔ شخصی الی نیست.</p><ul className="mt-5 grid gap-4 sm:grid-cols-2">{related.map(p=><li key={p.id} className="rounded-xl border border-line p-5"><Link className="font-bold underline" href={`${storefrontPaths[p.storefront]}/${p.slug}`}>{p.title}</Link><Link className="mt-4 block text-sm underline" href={`/fa/compare?ids=${product.id},${p.id}`}>مقایسهٔ این دو محصول</Link></li>)}</ul></section>;
}
