import { notFound } from 'next/navigation';
import { previewService } from '../../../../modules/content/infrastructure';
import { db } from '../../../../lib/db';
import { EliStory } from '../../../../components/content/eli-story';
import { parseEliPage } from '../../../../modules/content/domain/eli-page';
import { TravelNewsArticle } from '../../../../components/content/travel-news';
import { parseTravelNews } from '../../../../modules/content/domain/travel-news';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'پیش‌نمایش | TRAVELI', robots: { index: false, follow: false } };
export default async function Preview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  const { id } = await params;
  const token = (await searchParams).token;
  if (!token || !await previewService.verify(token, id)) notFound();
  const item = await db.content.findUniqueOrThrow({ where: { id } });
  if(item.kind==='news')return <TravelNewsArticle preview item={{...parseTravelNews(item.body),id:item.id,kind:'news',locale:'fa',slug:item.slug,title:item.title,version:item.version,state:item.state}} />;
  if(item.kind==='page'&&item.slug==='about-eli')return <><p className="bg-primary-soft p-4 text-center" role="status">پیش‌نمایش منتشرنشده</p><EliStory copy={parseEliPage(item.body).copy}/></>;
  return <main className="mx-auto max-w-3xl px-6 py-12"><p>پیش‌نمایش منتشرنشده</p><h1 className="my-8 text-4xl font-bold">{item.title}</h1><p className="whitespace-pre-wrap leading-9">{item.body}</p></main>;
}
