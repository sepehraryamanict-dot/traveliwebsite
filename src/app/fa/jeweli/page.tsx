import { CatalogList } from '../../../components/products/catalog-list';
import {TopProviders} from '../../../components/partners/top-providers';
import { parseCatalogQuery } from '../../../modules/products/domain/validation';
import { pageMetadata } from '../../../modules/seo/metadata';
import { redirect } from 'next/navigation';
import {parseCatalogPagination} from '../../../modules/products/domain/pagination';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
async function listingQuery(searchParams: Props['searchParams']):Promise<Record<string,string|string[]|undefined>> { const input = await searchParams; if (input.category === ''&&!input.page) redirect('/fa/jeweli'); return {...input,category:input.category===''?undefined:input.category}; }
export async function generateMetadata({ searchParams }: Props) { const query = await listingQuery(searchParams); return pageMetadata('/fa/jeweli', 'جوولی', { filtered: query.category !== undefined||query.page!==undefined }); }
export default async function Jeweli({ searchParams }: Props) { const input=await listingQuery(searchParams);return <CatalogList storefront="JEWELI" query={parseCatalogQuery(input)} pagination={parseCatalogPagination(input)} filters={input} providers={<TopProviders cohort="JEWELI"/>}/>; }
