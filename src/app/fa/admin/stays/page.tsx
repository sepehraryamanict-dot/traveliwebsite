import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../../lib/auth/guards';
import { accommodationService, accommodationMediaOptions } from '../../../../modules/accommodations/infrastructure';
import { StayForm } from '../../../../components/accommodations/stay-form';
import { pageMetadata } from '../../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('/fa/admin/stays', 'مدیریت اقامتگاه‌ها');
export default async function StayManagement() {
  let user;
  try { user = await requireRole('Admin'); } catch (error) { if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login'); if (error instanceof Error && error.message === 'FORBIDDEN') return <main className="mx-auto max-w-5xl p-8"><h1>دسترسی مجاز نیست</h1></main>; throw error; }
  const [items, media] = await Promise.all([accommodationService.list({ id: user.id, roles: user.roles.map(item => item.role) }), accommodationMediaOptions()]);
  return <main className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/admin" className="underline">پیشخوان مدیریت</Link><h1 className="my-5 text-3xl font-bold">مدیریت اقامتگاه‌ها</h1><p className="leading-8">ثبت اطلاعات مستند، بازبینی و انتشار؛ رزرو مستقیم هنوز فعال نیست.</p><section className="surface-card mt-7 p-6"><h2 className="text-xl font-bold">اقامتگاه‌های ثبت‌شده</h2>{items.length ? <ul className="mt-5 grid gap-4">{items.map(item => <li key={item.id} className="border-b border-line pb-4"><Link className="font-bold underline" href={`/fa/admin/stays/${item.id}`}>{item.title}</Link><p className="mt-2 text-sm">{item.state} · نسخه {item.version} · {item.publishedAt ? 'نسخهٔ عمومی فعال' : 'منتشر نشده'}</p></li>)}</ul> : <p className="mt-4">هنوز اقامتگاهی ثبت نشده است.</p>}</section><h2 className="mt-10 text-2xl font-bold">اقامتگاه جدید</h2><StayForm media={media} /></main>;
}
