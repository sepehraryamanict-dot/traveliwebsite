import Link from 'next/link';
import {db} from '../../../../lib/db';
import {tourAdmin} from '../../../../modules/tours/application/owner';
import {AdminAccessDenied} from '../../../../components/content/admin-access-denied';
import {TourForm} from '../../../../components/tours/tour-form';
import {readPublishedNarratives} from '../../../../modules/narrative/infrastructure/published';
import {pageMetadata} from '../../../../modules/seo/metadata';
export const dynamic='force-dynamic';
export const metadata=pageMetadata('/fa/admin/tours','مدیریت تور و رویداد');
export default async function AdminTours(){if(!await tourAdmin())return <AdminAccessDenied/>;const [rows,experiences]=await Promise.all([db.content.findMany({where:{kind:'tours',locale:'fa'},orderBy:{updatedAt:'desc'}}),readPublishedNarratives('EXPERIENCE')]);return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت تور و رویداد</h1><p className="mt-5 leading-8">اطلاعات و نوبت‌های اجرا را ثبت کنید؛ انتشار پس از بررسی انجام می‌شود. این بخش رزرو یا پرداخت دریافت نمی‌کند.</p><ul className="my-8">{rows.map(x=><li key={x.id} className="border-b py-4"><Link className="font-bold underline" href={'/fa/admin/tours/'+x.id}>{x.title}</Link> — {x.state} · نسخه {x.version}{x.publishedAt?' · نسخه زنده دارد':''}</li>)}</ul><h2 className="text-2xl font-bold">برنامه تازه</h2><TourForm experiences={experiences}/></main>;}
