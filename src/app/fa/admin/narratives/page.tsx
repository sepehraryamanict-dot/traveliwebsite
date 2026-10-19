import Link from 'next/link';
import {redirect} from 'next/navigation';
import {requireRole} from '../../../../lib/auth/guards';
import {narrativeRepository} from '../../../../modules/narrative/infrastructure';
import {loadNarrativeChoices} from '../../../../modules/narrative/infrastructure/choices';
import {readPublishedNarratives} from '../../../../modules/narrative/infrastructure/published';
import {narrativeStateLabels} from '../../../../modules/narrative/domain/workflow';
import {narrativePath} from '../../../../modules/narrative/domain/types';
import {NarrativeForm} from '../../../../components/narrative/editor-form';
import {AdminAccessDenied} from '../../../../components/content/admin-access-denied';
import {pageMetadata} from '../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/admin/narratives','مدیریت روایت‌ها و تجربه‌ها');
export default async function Manager(){
 try{await requireRole('Admin');}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');if(error instanceof Error&&error.message==='FORBIDDEN')return <AdminAccessDenied/>;throw error;}
 const [items,choices,visible]=await Promise.all([narrativeRepository.list(),loadNarrativeChoices(),readPublishedNarratives()]);const number=new Intl.NumberFormat('fa-IR');const live=new Set(visible.map(item=>item.id));
 return <main className="mx-auto max-w-6xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت روایت‌ها و تجربه‌ها</h1><p className="mt-5 leading-8 text-muted">هر تجربه را به روایت‌هایش پیوند دهید، رسانه و سئو را بررسی کنید و نسخهٔ تأییدشده را منتشر کنید.</p><dl className="surface-card mt-7 grid grid-cols-2 gap-6 p-6"><div><dt>ثبت‌شده</dt><dd className="mt-3 text-3xl font-bold">{number.format(items.length)}</dd></div><div><dt>در سایت قابل مشاهده</dt><dd className="mt-3 text-3xl font-bold">{number.format(visible.length)}</dd></div></dl>{items.length?<section aria-label="روایت‌های ثبت‌شده" className="mt-8 grid gap-5 sm:grid-cols-2">{items.map(item=><article key={item.id} className="surface-card p-6"><p className="text-sm font-bold text-muted">{item.kind==='JOURNEY'?'روایت':'تجربه'} · {narrativeStateLabels[item.state]}</p><h2 className="mt-4 break-words text-2xl font-bold">{item.title}</h2><p className="mt-4 text-sm text-muted">نسخه {number.format(item.version)}{live.has(item.id)?' · نسخه عمومی قابل مشاهده است':item.publishedAt?' · انتشار با وابستگی پنهان‌شده':' · هنوز عمومی نیست'}</p><div className="mt-5 flex flex-wrap gap-5"><Link href={`/fa/admin/narratives/${item.id}`} className="button-primary">ویرایش {item.title}</Link>{live.has(item.id)&&item.publishedSlug&&<Link href={narrativePath(item.kind,item.publishedSlug)!} className="py-3 font-bold underline">مشاهده نسخه عمومی</Link>}</div></article>)}</section>:<p className="surface-card mt-8 p-6 leading-8">هنوز روایت یا تجربه‌ای ثبت نشده است.</p>}<NarrativeForm choices={choices}/></main>;
}
