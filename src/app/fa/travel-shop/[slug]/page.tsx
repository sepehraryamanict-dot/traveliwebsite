import { notFound } from 'next/navigation';
import {db} from '../../../../lib/db';
import {ProductRatingRepository} from '../../../../modules/ratings/infrastructure/repository';
import { ProductDetail, detailProduct } from '../../../../components/products/product-detail';
import { pageMetadata } from '../../../../modules/seo/metadata';
import {PurchaseControl} from '../../../../components/commerce/purchase-control';
import {ProductReviews} from '../../../../components/ratings/product-reviews';
import {ProductEditorial} from '../../../../components/ratings/product-editorial';
import {RelatedRetailProducts} from '../../../../components/products/related-retail-products';
type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props) { const product = await detailProduct('TRAVEL_SHOP', (await params).slug); if (!product) notFound(); return { ...pageMetadata(`/fa/travel-shop/${product.slug}`, product.title), description: product.body.slice(0, 160) }; }
export default async function TravelProduct({ params }: Props) { const product = await detailProduct('TRAVEL_SHOP', (await params).slug); if (!product) notFound(); const ratings=await new ProductRatingRepository(db).summaries([product.id]).catch(()=>null); const rating=ratings?.status==='ready'?(ratings.byProductId[product.id]??{sum:'0',count:0,average:null}):null; return <ProductDetail rating={rating} product={product} purchase={await PurchaseControl({productId:product.id,variant:'equipment'})} reviews={await ProductReviews({productId:product.id})} editorial={await ProductEditorial({productId:product.id})} related={await RelatedRetailProducts({product})}/>; }
