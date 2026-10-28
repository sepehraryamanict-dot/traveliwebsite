import { notFound } from 'next/navigation';
import { ProductDetail, detailProduct } from '../../../../components/products/product-detail';
import { pageMetadata } from '../../../../modules/seo/metadata';
import {PurchaseControl} from '../../../../components/commerce/purchase-control';
import {ProductReviews} from '../../../../components/ratings/product-reviews';
import {ProductEditorial} from '../../../../components/ratings/product-editorial';
import {RelatedRetailProducts} from '../../../../components/products/related-retail-products';
type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props) { const product = await detailProduct('TRAVEL_SHOP', (await params).slug); if (!product) notFound(); return { ...pageMetadata(`/fa/travel-shop/${product.slug}`, product.title), description: product.body.slice(0, 160) }; }
export default async function TravelProduct({ params }: Props) { const product = await detailProduct('TRAVEL_SHOP', (await params).slug); if (!product) notFound(); return <ProductDetail product={product} purchase={await PurchaseControl({productId:product.id})} reviews={await ProductReviews({productId:product.id})} editorial={await ProductEditorial({productId:product.id})} related={await RelatedRetailProducts({product})}/>; }
