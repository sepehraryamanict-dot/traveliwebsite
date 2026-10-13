import { CatalogList } from '../../../components/products/catalog-list';
import { parseCatalogQuery } from '../../../modules/products/domain/validation';
import { pageMetadata } from '../../../modules/seo/metadata';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ searchParams }: Props) { const query = await searchParams; return pageMetadata('/fa/jeweli', 'جوولی', { filtered: query.category !== undefined }); }
export default async function Jeweli({ searchParams }: Props) { return <CatalogList storefront="JEWELI" query={parseCatalogQuery(await searchParams)} />; }
