import {notFound} from 'next/navigation';
import {db} from '../../../../../../lib/db';
import {tourAdmin} from '../../../../../../modules/tours/application/owner';
import {parseTourDraft} from '../../../../../../modules/tours/domain/validation';
import {TourDetailView} from '../../../../../../components/tours/tour-detail';
import {AdminAccessDenied} from '../../../../../../components/content/admin-access-denied';
export const dynamic='force-dynamic';
export const metadata={title:'پیش‌نمایش مدیریت تور | TRAVELI',robots:{index:false,follow:false}};
export default async function Preview({params}:{params:Promise<{id:string}>}){if(!await tourAdmin())return <AdminAccessDenied/>;const row=await db.content.findUnique({where:{id:(await params).id}});if(!row||row.kind!=='tours')notFound();return <TourDetailView now={new Date()} preview item={{id:row.id,slug:row.slug,title:row.title,body:row.body,publishedAt:row.publishedAt??row.createdAt,tour:row.tourDraft?parseTourDraft(row.tourDraft):null}}/>;}
