import Link from 'next/link';
import type { ContentDocument } from '../../modules/content/application/service';
export function ContentCard({ content }: { content: ContentDocument }) {
  return <article className="rounded-2xl border border-line bg-white p-7"><p className="text-sm text-muted">{content.kind === 'news' ? 'خبر سفر' : 'پیشنهاد سفر'}</p><h2 className="mt-4 text-2xl font-bold"><Link href={`/fa/${content.kind}/${content.slug}`}>{content.title}</Link></h2><p className="mt-4 line-clamp-3 leading-8">{content.body}</p></article>;
}
