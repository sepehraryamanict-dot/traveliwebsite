import { notFound } from 'next/navigation';
import { previewService } from '../../../../modules/content/infrastructure';
import { db } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'پیش‌نمایش | TRAVELI', robots: { index: false, follow: false } };
export default async function Preview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  const { id } = await params;
  const token = (await searchParams).token;
  if (!token || !await previewService.verify(token, id)) notFound();
  const item = await db.content.findUniqueOrThrow({ where: { id } });
  return <main className="mx-auto max-w-3xl px-6 py-12"><p>پیش‌نمایش منتشرنشده</p><h1 className="my-8 text-4xl font-bold">{item.title}</h1><p className="whitespace-pre-wrap leading-9">{item.body}</p></main>;
}
