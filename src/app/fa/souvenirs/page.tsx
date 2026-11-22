import { SouvenirCatalog } from '../../../components/products/souvenir-catalog';
import {SouvenirEliPicks} from '../../../components/products/souvenir-eli-picks';
import {TopProviders} from '../../../components/partners/top-providers';
import {readCatalogPage,readSouvenirFacets} from '../../../modules/products/infrastructure/catalog-page';
import {parseCatalogPagination} from '../../../modules/products/domain/pagination';
import { parseSouvenirQuery } from '../../../modules/products/domain/souvenirs';
import { pageMetadata } from '../../../modules/seo/metadata';
import {parseRatingQuery} from '../../../modules/ratings/domain/validation';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ searchParams }: Props) {
  const query = await searchParams;
  return { ...pageMetadata('/fa/souvenirs', 'سوغات؛ روایت ماندگار مقصد', { filtered: query.category !== undefined || query.destination !== undefined||query.minRating!==undefined||query.sort!==undefined||query.page!==undefined }), description: 'کشف سوغات، صنایع دستی و طعم‌های محلی با معرفی مقصد، سازنده و روایت مبدأ.' };
}
export default async function Souvenirs({ searchParams }: Props) {
  const input=await searchParams,query=parseSouvenirQuery(input),ratingQuery=parseRatingQuery(input);
  const [result,facets]=await Promise.all([readCatalogPage('SOUVENIR_SHOP',{query,pagination:parseCatalogPagination(input),ratingQuery,destination:query.destination}),readSouvenirFacets()]);
  return <SouvenirCatalog products={result.items} query={query} ratingQuery={ratingQuery} ratings={result.ratings} pageResult={result} facets={facets} filters={input} providers={<><SouvenirEliPicks/><TopProviders cohort="SOUVENIR_SHOP"/></>}/>;
}
