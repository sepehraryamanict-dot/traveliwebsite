import { requireRole } from '../../../../../lib/auth/guards';
import { db } from '../../../../../lib/db';
import { editContent, moveContent, issuePreview } from '../actions';
import { pageMetadata } from '../../../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/admin/content', 'ویرایش محتوا');
export default async function Editor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ preview?: string }> }) {
  await requireRole('Admin');
  const { id } = await params;
  const item = await db.content.findUniqueOrThrow({ where: { id } });
  const preview = (await searchParams).preview;
  const next = item.state === 'Draft' ? 'Internal Review' : item.state === 'Internal Review' ? 'Approved' : item.state === 'Approved' ? 'Published' : item.state === 'Published' ? 'Archived' : 'Draft';
  return <main className="mx-auto max-w-3xl px-6 py-12"><h1 className="text-3xl font-bold">{item.title}</h1><p className="my-6" role="status">{item.state}</p><p>نسخه: {item.version}</p>
    <form action={editContent.bind(null, id, item.version)} className="my-8 grid gap-4"><label>عنوان<input name="title" defaultValue={item.title} className="w-full rounded border p-3" required /></label><label>متن<textarea name="body" defaultValue={item.body} rows={5} className="w-full rounded border p-3" required /></label><button className="rounded border p-3">ذخیره ویرایش</button></form>
    <form action={moveContent.bind(null, id, item.version, next)}><button className="rounded bg-emerald-950 px-6 py-3 text-white">{next}</button></form>
    {item.publishedAt && item.state !== 'Published' && <form action={moveContent.bind(null, id, item.version, 'Archived')} className="mt-5"><button className="rounded border px-6 py-3">برداشتن نسخه منتشرشده</button></form>}
    <form action={issuePreview.bind(null, id)} className="mt-6"><button className="rounded border p-3">ایجاد لینک پیش‌نمایش</button></form>
    {preview && <a className="mt-5 inline-block underline" href={`/fa/preview/${id}?token=${preview}`}>مشاهده پیش‌نمایش</a>}
  </main>;
}
