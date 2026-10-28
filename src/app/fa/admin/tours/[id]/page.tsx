import Link from 'next/link';
import {notFound} from 'next/navigation';
import {db} from '../../../../../lib/db';
import {tourAdmin} from '../../../../../modules/tours/application/owner';
import {parseTourDraft} from '../../../../../modules/tours/domain/validation';
import {readPublishedNarratives} from '../../../../../modules/narrative/infrastructure/published';
import {AdminAccessDenied} from '../../../../../components/content/admin-access-denied';
import {TourForm,TourWorkflow} from '../../../../../components/tours/tour-form';
export const dynamic='force-dynamic';
export default async function EditTour({params}:{params:Promise<{id:string}>}){if(!await tourAdmin())return <AdminAccessDenied/>;const row=await db.content.findUnique({where:{id:(await params).id}});if(!row||row.kind!=='tours')notFound();const experiences=await readPublishedNarratives('EXPERIENCE');return <main className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/admin/tours" className="underline">فهرست تور و رویداد</Link><h1 className="text-3xl font-bold my-6">{row.title}</h1><p role="status">وضعیت: {row.state} · نسخه {row.version}</p><p className="my-4 leading-8">{row.publishedAt?'نسخه تأییدشده در سایت نمایش داده می‌شود؛ ویرایش پیش‌نویس آن را عوض نمی‌کند.':'این برنامه در سایت منتشر نیست.'}</p><div className="flex flex-wrap gap-5"><Link className="underline" href={'/fa/admin/tours/'+row.id+'/preview'}>پیش‌نمایش پیش‌نویس ذخیره‌شده</Link>{row.publishedAt&&<Link className="underline" href={'/fa/tours/'+row.slug}>مشاهده نسخه زنده</Link>}</div><TourForm key={row.version} item={{id:row.id,version:row.version,title:row.title,body:row.body,...(row.tourDraft?{tourDraft:parseTourDraft(row.tourDraft)}:{})}} experiences={experiences}/><TourWorkflow key={'workflow-'+row.version} id={row.id} version={row.version} state={row.state} live={!!row.publishedAt}/></main>;}
