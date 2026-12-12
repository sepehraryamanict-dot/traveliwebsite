import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../../../lib/auth/guards';
import { db } from '../../../../../lib/db';
import { parseEliPage } from '../../../../../modules/content/domain/eli-page';
import { EliPageEditor } from '../../../../../components/content/eli-page-editor';
import { EditorialWorkflow } from '../../../../../components/content/editor-form';
import { AdminAccessDenied } from '../../../../../components/content/admin-access-denied';
import { pageMetadata } from '../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';
export const metadata=pageMetadata('/fa/admin/pages/about-eli','ویرایش درباره الی');
export default async function EliEditor({searchParams}:{searchParams:Promise<{saved?:string;preview?:string}>}){
 try{await requireRole('Admin');}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');if(error instanceof Error&&error.message==='FORBIDDEN')return <AdminAccessDenied/>;throw error;}
 const item=await db.content.findUnique({where:{locale_kind_slug:{locale:'fa',kind:'page',slug:'about-eli'}}});
 const parsed=parseEliPage(item?.body);
 const query=await searchParams;
 const previewLink=item&&query.preview?<a className="my-5 inline-block underline" href={`/fa/preview/${item.id}?${new URLSearchParams({token:query.preview})}`}>مشاهده پیش‌نمایش طراحی</a>:null;
 return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">روایت و تصاویر درباره الی</h1><div className="mt-5 flex flex-wrap gap-6"><Link href="/fa/admin/pages" className="underline">مدیریت صفحات</Link><Link href="/fa/about-eli" className="underline">مشاهده صفحه عمومی</Link></div><p className="mt-5 leading-8 text-muted">متن‌ها، ترتیب فصل‌ها و تصاویر را ویرایش کنید. ذخیره، پیش‌نویس می‌سازد؛ انتشار از گردش بررسی و تأیید پایین صفحه انجام می‌شود.</p>{query.saved==='1'&&<p role="status" className="mt-5 rounded-xl bg-primary-soft p-4">پیش‌نویس ذخیره شد؛ برای نمایش عمومی آن را بررسی و منتشر کنید.</p>}{!parsed.valid&&<p role="alert" className="mt-5">ساختار پیش‌نویس معتبر نیست؛ پیش از ذخیره، متن قبلی را در سوابق بررسی کنید.</p>}<EliPageEditor key={item?.version??0} id={item?.id??null} version={item?.version??0} initial={parsed.copy}/>{item&&<><p className="mb-4">وضعیت: {item.state}؛ نسخه: {item.version}</p><EditorialWorkflow id={item.id} version={item.version} state={item.state} publishedAt={item.publishedAt}/>{previewLink}</>}</main>;
}
