import Link from 'next/link';
import Image from 'next/image';
import type {PublicCollection} from '../../modules/collections/domain/types';
import type {PublicProduct} from '../../modules/products/domain/types';
import {ProductCard} from '../products/product-card';
export function CollectionView({collection,products,preview=false}:{collection:PublicCollection;products:PublicProduct[];preview?:boolean}){
 return <main id="main" className="store-container py-12"><Link href="/fa/jeweli/collections" className="underline">بازگشت به Collections</Link>{preview&&<p role="status" className="surface-card mt-6 p-4">پیش‌نمایش مدیریت؛ تغییرات منتشر نشده‌اند. فقط محصولات منتشرشده نمایش داده می‌شوند.</p>}<p className="store-eyebrow mt-10" lang="en">JEWELI / COLLECTIONS</p><h1 className="mt-4 text-4xl font-bold">{collection.title}</h1><p className="mt-6 max-w-3xl whitespace-pre-wrap leading-9">{collection.description}</p>{collection.coverMediaId&&!preview&&<Image className="mt-8 rounded-xl" src={`/api/collections/${collection.id}/cover`} alt={collection.title} width={1200} height={640} unoptimized/>}{products.length?<div className="store-product-grid">{products.map(product=><ProductCard key={product.id} product={product}/>)}</div>:<p role="status" className="surface-card mt-10 p-8">در حال حاضر محصول منتشرشده‌ای در این کالکشن وجود ندارد.</p>}</main>;
}
