import { requireRole } from '../../../../../lib/auth/guards';
import { db } from '../../../../../lib/db';
import { redirect, notFound } from 'next/navigation';
import { EditorialForm, EditorialWorkflow } from '../../../../../components/content/editor-form';
import { AdminAccessDenied } from '../../../../../components/content/admin-access-denied';
import { contentPublicPath } from '../../../../../modules/content/domain/pages';
import Link from 'next/link';
import { pageMetadata } from '../../../../../modules/seo/metadata';
import {ContactSettingsHelp} from '../../../../../components/content/contact-settings-help';
export const metadata = pageMetadata('/fa/admin/content', 'ویرایش محتوا');
export default async function Editor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ preview?: string }> }) {
  try { await requireRole('Admin'); }
  catch(error) { if(error instanceof Error && error.message==='AUTH_REQUIRED') redirect('/fa/login'); if(error instanceof Error && error.message==='FORBIDDEN') return <AdminAccessDenied/>; throw error; }
  const { id } = await params;
  const item = await db.content.findUnique({ where: { id } });
  if (!item) notFound();
  if(item.kind==='page'&&item.slug==='about-eli'){
    const token=(await searchParams).preview;
    redirect('/fa/admin/pages/about-eli'+(token?'?'+new URLSearchParams({preview:token}):''));
  }
  if(item.kind==='tours')redirect('/fa/admin/tours/'+item.id);
  const preview = (await searchParams).preview;
  const publicPath = contentPublicPath(item.kind,item.slug);
  return <main className="mx-auto max-w-3xl px-6 py-12"><h1 className="text-3xl font-bold">{item.title}</h1><p className="my-6" role="status">{item.state}</p><p>نسخه: {item.version}</p>
    <Link href={item.kind==='page'?'/fa/admin/pages':'/fa/admin/content'} className="font-bold underline">بازگشت به فهرست</Link>
    {item.publishedAt && publicPath && <Link href={publicPath} className="ms-5 font-bold underline">مشاهده نسخه منتشرشده</Link>}
    <p className="mt-5 text-sm leading-7 text-muted">پیش از بررسی، انتشار یا پیش‌نمایش، ویرایش را ذخیره کنید. این عملیات روی متن ذخیره‌شده انجام می‌شود.</p>
    {item.kind==='page'&&item.slug==='contact'&&<ContactSettingsHelp body={item.body}/>}
    <EditorialForm id={id} version={item.version} title={item.title} body={item.body} news={item.kind==='news'}/>
    <EditorialWorkflow id={id} version={item.version} state={item.state} publishedAt={item.publishedAt}/>
    {typeof preview==='string' && preview && <a className="mt-5 inline-block underline" href={`/fa/preview/${id}?${new URLSearchParams({token:preview})}`}>مشاهده پیش‌نمایش</a>}
  </main>;
}
