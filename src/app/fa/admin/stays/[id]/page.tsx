import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireRole } from '../../../../../lib/auth/guards';
import { accommodationService, accommodationMediaOptions } from '../../../../../modules/accommodations/infrastructure';
import { StayForm, StayWorkflow } from '../../../../../components/accommodations/stay-form';
import { pageMetadata } from '../../../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('/fa/admin/stays', 'ویرایش اقامتگاه');
export default async function EditStay({ params }: { params: Promise<{ id: string }> }) {
  let user;
  try { user = await requireRole('Admin'); } catch (error) { if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login'); if (error instanceof Error && error.message === 'FORBIDDEN') return <main className="p-8"><h1>دسترسی مجاز نیست</h1></main>; throw error; }
  const { id } = await params;
  let item;
  try { item = await accommodationService.get({ id: user.id, roles: user.roles.map(role => role.role) }, id); } catch (error) { if (error instanceof Error && error.message === 'NOT_FOUND') notFound(); throw error; }
  const media = await accommodationMediaOptions();
  return <main className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/admin/stays" className="underline">همه اقامتگاه‌ها</Link><h1 className="my-5 text-3xl font-bold">ویرایش {item.title}</h1><StayWorkflow item={item} /><StayForm key={`${item.id}-${item.version}`} item={item} media={media} /></main>;
}
