import Link from 'next/link';
import { db } from '../../../../lib/db';
import { requireRole } from '../../../../lib/auth/guards';
import { NewsCreateForm } from '../../../../components/content/editor-form';
import { pageMetadata } from '../../../../modules/seo/metadata';

import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '../../../../components/content/admin-access-denied';
export const metadata = pageMetadata('/fa/admin/content', 'مدیریت محتوا');
export default async function AdminContent() {
  try { await requireRole('Admin'); }
  catch(error) { if(error instanceof Error && error.message==='AUTH_REQUIRED') redirect('/fa/login'); if(error instanceof Error && error.message==='FORBIDDEN') return <AdminAccessDenied/>; throw error; }
  const content = await db.content.findMany({ orderBy: { updatedAt: 'desc' } });

  return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت محتوا</h1><div className="mt-5 flex flex-wrap gap-6"><Link href="/fa/admin/products" className="font-bold underline">مدیریت محصولات</Link><Link href="/fa/admin/pages" className="font-bold underline">مدیریت صفحات سایت</Link><Link href="/fa/admin/tours" className="font-bold underline">ایجاد و مدیریت تور و رویداد</Link></div><p className="mt-5 leading-8">فرم زیر برای خبر است. برای ثبت تور و زمان‌بندی، پیش از وارد کردن اطلاعات از مدیریت تور و رویداد استفاده کنید.</p><NewsCreateForm /><ul>{content.map(item => <li key={item.id} className="border-b py-4"><Link href={`/fa/admin/content/${item.id}`}>{item.title}</Link> — {item.state}</li>)}</ul></main>;
}
