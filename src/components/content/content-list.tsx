import { publishedContent } from '../../modules/content/infrastructure/published';
import { ContentCard } from './content-card';
export async function ContentList({ kind, title }: { kind: 'news' | 'tours'; title: string }) {
  const content = (await publishedContent()).filter(item => item.kind === kind);
  return <main className="mx-auto max-w-6xl px-6 py-14"><h1 className="text-4xl font-bold">{title}</h1><div className="mt-10 grid gap-6 sm:grid-cols-2">{content.map(item => <ContentCard key={item.id} content={item} />)}</div>{!content.length && <p className="mt-8">هنوز محتوایی منتشر نشده است.</p>}</main>;
}
