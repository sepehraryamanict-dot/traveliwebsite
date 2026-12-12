import { StayDirectory } from '../../../components/accommodations/stay-directory';
import {CooperationCTA} from '../../../components/partners/shared';
import {TopProviders} from '../../../components/partners/top-providers';
import { Suspense } from 'react';
import StayLoading from '../../../components/accommodations/stay-loading';
import type { StayQuery } from '../../../modules/accommodations/domain/types';
import { parseStayQuery } from '../../../modules/accommodations/domain/validation';
import { readPublishedStays } from '../../../modules/accommodations/infrastructure/published';
import { pageMetadata } from '../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ searchParams }: Props) { return pageMetadata('/fa/stays', 'کشف اقامتگاه‌ها', { filtered: Object.keys(await searchParams).length > 0 }); }
export default async function Stays({ searchParams }: Props) {
  const query = parseStayQuery(await searchParams);
  return <div className="stay-experience"><Suspense fallback={<StayLoading />}><StayResults query={query} /></Suspense><TopProviders cohort="STAYS"/><CooperationCTA channel="STAYS"/></div>;
}
async function StayResults({ query }: { query: StayQuery }) {
  const [result, discovery] = await Promise.all([readPublishedStays(query), readPublishedStays(parseStayQuery({}))]);
  const origin = process.env.APP_URL ?? 'http://localhost:3000';
  const schema = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'اقامتگاه‌های تراولی', itemListElement: result.items.map((item, index) => ({ '@type': 'ListItem', position: (result.page - 1) * 12 + index + 1, name: item.title, url: `${origin}/fa/stays/${item.slug}` })) };
  return <><StayDirectory query={query} result={result} discoveryItems={discovery.items} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} /></>;
}
