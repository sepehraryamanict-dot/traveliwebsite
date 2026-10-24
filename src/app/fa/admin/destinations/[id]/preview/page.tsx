import {requireDestinationAdmin} from '../../../../../../modules/destinations/infrastructure/admin-guard';
import {destinationService} from '../../../../../../modules/destinations/infrastructure';
import {parseDestination,publicDestinationDefinition} from '../../../../../../modules/destinations/domain/destination';
export const dynamic='force-dynamic';
export const metadata={title:'پیش‌نمایش خصوصی مقصد',robots:{index:false,follow:false}};
export default async function Preview({params}:{params:Promise<{id:string}>}){const actor=await requireDestinationAdmin();const{id}=await params;const row=await destinationService.get(actor,id);const d=publicDestinationDefinition(parseDestination(row.definition));return <main className="mx-auto max-w-4xl p-8"><p>پیش‌نمایش خصوصی؛ این محتوا منتشر نشده است.</p><h1 className="my-5 text-3xl font-bold">{d.title}</h1><p>{d.introduction}</p><p className="my-8 whitespace-pre-wrap leading-9">{d.body}</p><p>منبع: {d.sourceDescription} · {d.checkedDate}</p></main>;}
