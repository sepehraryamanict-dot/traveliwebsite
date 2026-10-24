import { SouvenirCatalog } from '../../../components/products/souvenir-catalog';
import { publishedProducts } from '../../../modules/products/infrastructure/published';
import { parseSouvenirQuery } from '../../../modules/products/domain/souvenirs';
import { pageMetadata } from '../../../modules/seo/metadata';
import {catalogRatings} from '../../../modules/ratings/runtime';
import {parseRatingQuery} from '../../../modules/ratings/domain/validation';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ searchParams }: Props) {
  const query = await searchParams;
  return { ...pageMetadata('/fa/souvenirs', 'سوغات؛ روایت ماندگار مقصد', { filtered: query.category !== undefined || query.destination !== undefined||query.minRating!==undefined||query.sort!==undefined }), description: 'کشف سوغات، صنایع دستی و طعم‌های محلی با معرفی مقصد، سازنده و روایت مبدأ.' };
}
export default async function Souvenirs({ searchParams }: Props) {
  const input=await searchParams,products=await publishedProducts('SOUVENIR_SHOP');return <SouvenirCatalog products={products} query={parseSouvenirQuery(input)} ratingQuery={parseRatingQuery(input)} ratings={await catalogRatings(products.map(product=>product.id))}/>;
}
