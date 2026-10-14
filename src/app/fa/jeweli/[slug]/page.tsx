import { notFound } from 'next/navigation';
import { ProductDetail, detailProduct } from '../../../../components/products/product-detail';
import { pageMetadata } from '../../../../modules/seo/metadata';
import {PurchaseControl} from '../../../../components/commerce/purchase-control';
type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props) { const product = await detailProduct('JEWELI', (await params).slug); if (!product) notFound(); return { ...pageMetadata(`/fa/jeweli/${product.slug}`, product.title), description: product.body.slice(0, 160) }; }
export default async function JeweliProduct({ params }: Props) { const product = await detailProduct('JEWELI', (await params).slug); if (!product) notFound(); return <ProductDetail product={product} purchase={await PurchaseControl({productId:product.id})} />; }
