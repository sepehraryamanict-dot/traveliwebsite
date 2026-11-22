import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminAccessDenied } from '../../../../../components/content/admin-access-denied';
import { homeCardDefaults } from '../../../../../components/home/home-card-defaults';
import { requireRole } from '../../../../../lib/auth/guards';
import { loadHomeCardCopy } from '../../../../../modules/content/home-card-copy';
import { updateHomeCard } from '../home-card-actions';

export default async function HomeCardsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  try {
    await requireRole('Admin');
  } catch (error) {
    if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login');
    if (error instanceof Error && error.message === 'FORBIDDEN') return <AdminAccessDenied />;
    throw error;
  }

  const [copy, { status }] = await Promise.all([loadHomeCardCopy(), searchParams]);
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/fa/admin/pages" className="underline">مدیریت صفحات سایت</Link>
      <h1 className="my-5 text-3xl font-bold">کارت‌های صفحهٔ هوم</h1>
      {status === 'saved' && <p role="status">متن کارت ذخیره شد.</p>}
      {status === 'invalid' && <p role="alert">عنوان را وارد کنید و محدودیت طول متن را رعایت کنید.</p>}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {homeCardDefaults.map(card => {
          const text = copy.find(item => item.id === card.id) ?? card;
          return (
            <form key={card.id} action={updateHomeCard} className="surface-card grid gap-4 p-6">
              <h2 className="text-lg font-bold">{card.title}</h2>
              <input type="hidden" name="id" value={card.id} />
              <label className="grid gap-1">
                عنوان
                <input className="rounded border p-2" name="title" defaultValue={text.title} required maxLength={60} />
              </label>
              <label className="grid gap-1">
                زیرعنوان (اختیاری)
                <input className="rounded border p-2" name="subtitle" defaultValue={text.subtitle} maxLength={100} />
              </label>
              <button type="submit" className="button-primary justify-self-start">ذخیرهٔ متن کارت</button>
            </form>
          );
        })}
      </div>
    </main>
  );
}
