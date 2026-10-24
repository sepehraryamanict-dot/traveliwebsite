import Link from 'next/link';
import Image from 'next/image';
import { storefrontPaths, type PublicProduct } from '../../modules/products/domain/types';
import { formatProductPrice } from '../../modules/seo/product-data';
import {RatingBadge} from '../ratings/rating-controls';
import type {RatingSummary} from '../../modules/ratings/domain/types';
import {categoryDisplayName} from '../../modules/products/domain/category-labels';
export function ProductCard({ product,rating }: { product: PublicProduct;rating?:RatingSummary|null }) {
  const price = formatProductPrice(product.priceMinor, product.currency);
  return <article className="surface-card store-product-card flex min-w-0 flex-col overflow-hidden">
    <div className="store-product-media relative flex aspect-[3/2] items-center justify-center border-b border-line bg-surface">{product.mediaUrl ? <Image src={product.mediaUrl} alt={product.seedOnly ? 'طرح نمونه آزمایشی؛ تصویر محصول واقعی نیست' : product.title} width={480} height={320} unoptimized className="h-full w-full object-contain" /> : <span className="text-muted">تصویر محصول ثبت نشده است</span>}{product.seedOnly && <span className="absolute end-4 top-4 rounded-full bg-accent px-3 py-1 text-xs font-bold">نمونه آزمایشی</span>}</div>
    <div className="flex flex-1 flex-col p-6"><p className="text-sm text-muted">{categoryDisplayName({storefront:product.storefront,slug:product.categorySlug,name:product.categoryName})}</p><h2 className="mt-3 text-xl font-bold"><Link className="underline-offset-4 hover:underline" href={`${storefrontPaths[product.storefront]}/${product.slug}`}>{product.title}</Link></h2><p className="mt-4 line-clamp-2 text-sm leading-7 text-muted">{product.body}</p>{product.storefront!=='JEWELI'&&<><RatingBadge summary={rating??null}/><Link className="mt-4 inline-block text-sm font-bold underline" href={`/fa/compare?ids=${product.id}`}>مقایسهٔ محصول</Link></>} {price && <p className="mt-6 border-t border-line pt-4 font-bold">{price}</p>}</div>
  </article>;
}
