import { notFound } from 'next/navigation';
import { TravelNewsArticle } from '../../../../components/content/travel-news';
import { publishedContent } from '../../../../modules/content/infrastructure/published';
import { newsPath, normalizeNewsSearch, toTravelNews } from '../../../../modules/content/domain/travel-news';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { structuredData } from '../../../../modules/seo/structured-data';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const content = (await publishedContent()).find(item => item.kind === 'news' && item.slug === slug);
  if (!content) notFound();
  const item = toTravelNews(content);
  const description = item.summary || item.body.slice(0, 160);
  return { ...pageMetadata(newsPath + '/' + slug, item.title), description,
    openGraph: { type: 'article' as const, title: item.title, description, images: item.image ? [item.image] : undefined } };
}

export default async function NewsDetail({ params }: Props) {
  const { slug } = await params;
  const news = (await publishedContent()).filter(item => item.kind === 'news').map(toTravelNews);
  const item = news.find(entry => entry.slug === slug);
  if (!item) notFound();
  const related = news.filter(entry => entry.id !== item.id && (
    (item.destination && normalizeNewsSearch(item.destination) === normalizeNewsSearch(entry.destination)) ||
    (item.category && item.category === entry.category)
  )).slice(0, 3);
  return <>
    <TravelNewsArticle item={item} related={related} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData({ ...item, publishedAt: item.firstPublishedAt ?? item.publishedAt }, process.env.APP_URL ?? 'http://localhost:3000') }} />
  </>;
}
