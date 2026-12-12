import Link from 'next/link';
import type { ContentDocument } from '../../modules/content/application/service';
import { contentPublicPath } from '../../modules/content/domain/pages';
import { parseTravelNews } from '../../modules/content/domain/travel-news';
function newsExcerpt(body: string) { const item = parseTravelNews(body); return item.summary || item.body; }
export function ContentCard({ content }: { content: ContentDocument }) {
  const href = contentPublicPath(content.kind, content.slug);
  if (!href) return null;
  return <article className="rounded-2xl border border-line bg-white p-7"><p className="text-sm text-muted">{content.kind === 'news' ? 'خبر سفر' : content.kind === 'page' ? 'صفحه سایت' : 'پیشنهاد سفر'}</p><h2 className="mt-4 text-2xl font-bold"><Link href={href}>{content.title}</Link></h2><p className="mt-4 line-clamp-3 leading-8">{content.kind === 'news' ? newsExcerpt(content.body) : content.body}</p></article>;
}
