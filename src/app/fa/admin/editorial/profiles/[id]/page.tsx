import {requireEditorial} from '../../guard';
import {editorialRepository} from '../../../../../../modules/ratings/editorial-runtime';
import {EditorialForm} from '../../../../../../components/ratings/editorial-form';
export const dynamic='force-dynamic';
export default async function Profile({params}:{params:Promise<{id:string}>}){
 const actor=await requireEditorial(),r=await editorialRepository.adminProfile(actor.id,(await params).id);
 return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">پروفایل — نسخهٔ {r.version}</h1><p className="mt-5 break-all">نسخهٔ عمومی: {r.publishedRevisionId??'منتشر نشده'}</p><EditorialForm command={{operation:'save-profile',id:r.id,version:r.version}} definition={r.definition} label="ذخیرهٔ معیارهای تازه"/><EditorialForm command={{operation:'publish-profile',id:r.id,version:r.version}} label="انتشار پروفایل" help="تغییر وزن‌ها، امتیاز ارزیابی‌های قبلی را بازنویسی نمی‌کند؛ ارزیابی جدید باید نسخهٔ مطلوب را صریحاً انتخاب کند."/><ul className="mt-8">{r.revisions.map(v=><li key={v.id} className="mt-3 break-all">نسخه {v.version} — {v.state} — {v.id}</li>)}</ul></main>;
}
