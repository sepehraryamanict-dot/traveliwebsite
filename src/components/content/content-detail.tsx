import { notFound } from 'next/navigation';
import { publishedContent } from '../../modules/content/infrastructure/published';
import { structuredData } from '../../modules/seo/structured-data';
export async function ContentDetail({ kind, slug }: { kind: 'news' | 'tours'; slug: string }) {
  const content = (await publishedContent()).find(item => item.kind === kind && item.slug === slug);
  if (!content) notFound();
  return <main className="mx-auto max-w-3xl px-6 py-16"><article><h1 className="text-4xl leading-relaxed font-bold">{content.title}</h1>{content.publishedAt && <time dateTime={content.publishedAt.toISOString()} className="mt-6 block">{new Intl.DateTimeFormat('fa-IR').format(content.publishedAt)}</time>}<p className="mt-10 whitespace-pre-wrap text-lg leading-10">{content.body}</p></article><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(content, process.env.APP_URL ?? 'http://localhost:3000') }} /></main>;
}
