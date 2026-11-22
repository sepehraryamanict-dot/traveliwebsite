import { loadHomeCardCopy } from '../../modules/content/home-card-copy';
import { notFound } from 'next/navigation';
import { pageMetadata } from '../../modules/seo/metadata';
import { publishedContent } from '../../modules/content/infrastructure/published';
import { TraveliHome } from '../../components/home/traveli-home';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  return pageMetadata('/fa', 'سفر، تجربه و روایت');
}
export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  const [content, cardCopy] = await Promise.all([publishedContent(), loadHomeCardCopy()]);
  return <TraveliHome content={content} cardCopy={cardCopy} />;
}
