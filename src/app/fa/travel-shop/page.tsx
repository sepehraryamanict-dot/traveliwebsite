import { CatalogList } from '../../../components/products/catalog-list';
import {TopProviders} from '../../../components/partners/top-providers';
import { parseCatalogQuery } from '../../../modules/products/domain/validation';
import { pageMetadata } from '../../../modules/seo/metadata';
import { redirect } from 'next/navigation';
import {parseRatingQuery} from '../../../modules/ratings/domain/validation';
import {parseCatalogPagination} from '../../../modules/products/domain/pagination';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
async function listingQuery(searchParams: Props['searchParams']):Promise<Record<string,string|string[]|undefined>> { const input = await searchParams; if (input.category === ''&&!input.minRating&&(!input.sort||input.sort==='default')&&!input.page) redirect('/fa/travel-shop'); return {...input,category:input.category===''?undefined:input.category}; }
export async function generateMetadata({ searchParams }: Props) { const query = await listingQuery(searchParams); return pageMetadata('/fa/travel-shop', 'تجهیزات سفر', { filtered: query.category !== undefined||query.minRating!==undefined||query.sort!==undefined||query.page!==undefined }); }
export default async function TravelShop({ searchParams }: Props) { const input=await listingQuery(searchParams);return <CatalogList storefront="TRAVEL_SHOP" query={parseCatalogQuery(input)} ratingQuery={parseRatingQuery(input)} pagination={parseCatalogPagination(input)} filters={input} providers={<TopProviders cohort="TRAVEL_SHOP"/>}/>; }
