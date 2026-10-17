import { SouvenirCatalog } from '../../../components/products/souvenir-catalog';
import { publishedProducts } from '../../../modules/products/infrastructure/published';
import { parseSouvenirQuery } from '../../../modules/products/domain/souvenirs';
import { pageMetadata } from '../../../modules/seo/metadata';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ searchParams }: Props) {
  const query = await searchParams;
  return { ...pageMetadata('/fa/souvenirs', 'سوغات؛ روایت ماندگار مقصد', { filtered: query.category !== undefined || query.destination !== undefined }), description: 'کشف سوغات، صنایع دستی و طعم‌های محلی با معرفی مقصد، سازنده و روایت مبدأ.' };
}
export default async function Souvenirs({ searchParams }: Props) {
  return <SouvenirCatalog products={await publishedProducts('SOUVENIR_SHOP')} query={parseSouvenirQuery(await searchParams)} />;
}
