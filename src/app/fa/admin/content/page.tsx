import Link from 'next/link';
import { db } from '../../../../lib/db';
import { requireRole } from '../../../../lib/auth/guards';
import { createContent } from './actions';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { mediaRepository } from '../../../../modules/content/infrastructure';
import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '../../../../components/content/admin-access-denied';
export const metadata = pageMetadata('/fa/admin/content', 'مدیریت محتوا');
export default async function AdminContent() {
  try { await requireRole('Admin'); }
  catch(error) { if(error instanceof Error && error.message==='AUTH_REQUIRED') redirect('/fa/login'); if(error instanceof Error && error.message==='FORBIDDEN') return <AdminAccessDenied/>; throw error; }
  const content = await db.content.findMany({ orderBy: { updatedAt: 'desc' } });
  const media = await mediaRepository.list();
  return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت محتوا</h1><div className="mt-5 flex flex-wrap gap-6"><Link href="/fa/admin/products" className="font-bold underline">مدیریت محصولات</Link><Link href="/fa/admin/pages" className="font-bold underline">مدیریت صفحات سایت</Link><Link href="/fa/admin/tours" className="font-bold underline">ایجاد و مدیریت تور و رویداد</Link></div><p className="mt-5 leading-8">فرم زیر برای خبر است. برای ثبت تور و زمان‌بندی، پیش از وارد کردن اطلاعات از مدیریت تور و رویداد استفاده کنید.</p><form action={createContent} className="my-8 grid gap-5">
    <label>عنوان<input name="title" required maxLength={180} className="mt-2 w-full rounded border p-3" /></label>
    <label>شناسه URL<input name="slug" required pattern="[a-z0-9-]+" dir="ltr" className="mt-2 w-full rounded border p-3" /></label>
    <label>نوع محتوا<select name="kind" className="ms-4 rounded border p-3"><option value="news">خبر</option></select></label>
    <label>متن<textarea name="body" required rows={5} className="mt-2 w-full rounded border p-3" /></label>
    <label>رسانه<select name="mediaId" className="ms-4 rounded border p-3"><option value="">بدون رسانه</option>{media.map(item => <option key={item.id} value={item.id}>{item.alt}</option>)}</select></label>
    <button className="rounded bg-primary p-4 text-ink">ایجاد پیش‌نویس</button>
  </form><ul>{content.map(item => <li key={item.id} className="border-b py-4"><Link href={`/fa/admin/content/${item.id}`}>{item.title}</Link> — {item.state}</li>)}</ul></main>;
}
