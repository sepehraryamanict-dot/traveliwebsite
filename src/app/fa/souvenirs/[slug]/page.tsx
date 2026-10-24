import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductDetail, detailProduct } from '../../../../components/products/product-detail';
import { PurchaseControl } from '../../../../components/commerce/purchase-control';
import {ProductReviews} from '../../../../components/ratings/product-reviews';
import {ProductEditorial} from '../../../../components/ratings/product-editorial';
import {RelatedRetailProducts} from '../../../../components/products/related-retail-products';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { souvenirKindLabels } from '../../../../modules/products/domain/souvenirs';
type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props) {
  const product = await detailProduct('SOUVENIR_SHOP', (await params).slug);
  if (!product?.souvenir) notFound();
  return { ...pageMetadata(`/fa/souvenirs/${product.slug}`, product.title), description: product.body.slice(0, 160) };
}
export default async function SouvenirDetail({ params }: Props) {
  const product = await detailProduct('SOUVENIR_SHOP', (await params).slug);
  if (!product?.souvenir) notFound();
  const origin = product.souvenir;
  return <ProductDetail product={product} purchase={await PurchaseControl({ productId: product.id })} reviews={await ProductReviews({productId:product.id})} editorial={await ProductEditorial({productId:product.id})} related={await RelatedRetailProducts({product})}><section aria-label="منشأ سوغات" className="souvenir-container pb-14"><div className="rounded-2xl border border-[#d6ccbc] bg-white p-7"><p className="souvenir-eyebrow">{souvenirKindLabels[origin.kind]}</p><h2 className="mt-4 text-2xl font-bold">روایت مبدأ</h2><dl className="mt-6 grid gap-6 sm:grid-cols-2">{[['مقصد', origin.destinationName], ['سازنده', origin.maker], ['روش تولید', origin.productionMethod], ['داستان مبدأ', origin.originStory], ['وضعیت اصالت', origin.authenticityStatus === 'VERIFIED' ? 'تأییدشده با شواهد ثبت‌شده' : 'هنوز تأیید نشده'], ...(origin.authenticityEvidence ? [['شواهد اصالت', origin.authenticityEvidence]] : []), ...Object.entries(origin.food ?? {}).map(([key, value]) => [({ ingredients: 'مواد تشکیل‌دهنده', allergens: 'مواد حساسیت‌زا', netWeight: 'وزن خالص', bestBeforeOrShelfLife: 'تاریخ مصرف یا ماندگاری' } as Record<string, string>)[key], value])].map(([key, value]) => <div key={key}><dt className="font-bold">{key}</dt><dd className="mt-2 whitespace-pre-wrap break-words leading-8">{value}</dd></div>)}</dl><Link className="mt-7 inline-block underline" href={`/fa/souvenirs?destination=${encodeURIComponent(origin.destinationSlug)}`}>سوغات دیگر از {origin.destinationName}</Link></div></section></ProductDetail>;
}
