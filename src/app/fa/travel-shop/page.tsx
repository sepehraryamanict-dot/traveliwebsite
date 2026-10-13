import { CatalogList } from '../../../components/products/catalog-list';
import { parseCatalogQuery } from '../../../modules/products/domain/validation';
import { pageMetadata } from '../../../modules/seo/metadata';
import { redirect } from 'next/navigation';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
async function listingQuery(searchParams: Props['searchParams']) { const input = await searchParams; if (input.category === '') redirect('/fa/travel-shop'); return input; }
export async function generateMetadata({ searchParams }: Props) { const query = await listingQuery(searchParams); return pageMetadata('/fa/travel-shop', 'تجهیزات سفر', { filtered: query.category !== undefined }); }
export default async function TravelShop({ searchParams }: Props) { return <CatalogList storefront="TRAVEL_SHOP" query={parseCatalogQuery(await listingQuery(searchParams))} />; }
