import { ContentDetail } from '../../../../components/content/content-detail';
import { publishedContent } from '../../../../modules/content/infrastructure/published';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = (await publishedContent()).find(item => item.kind === 'tours' && item.slug === slug);
  if (!content) notFound();
  return pageMetadata(`/fa/tours/${slug}`, content.title);
}
export default async function TourDetail({ params }: { params: Promise<{ slug: string }> }) { return <ContentDetail kind="tours" slug={(await params).slug} />; }
