import {requireEditorial} from '../guard';
import {editorialRepository} from '../../../../../modules/ratings/editorial-runtime';
import {EditorialForm} from '../../../../../components/ratings/editorial-form';
import type {EditorialKind} from '../../../../../modules/ratings/domain/editorial';
export const dynamic='force-dynamic';
export default async function EditorialRecord({params}:{params:Promise<{id:string}>}){
 const actor=await requireEditorial(),r=await editorialRepository.adminRead(actor.id,(await params).id),command={id:r.id,version:r.version,productId:r.productId,kind:r.kind as EditorialKind};
 return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">ویرایش {r.kind} — نسخهٔ {r.version}</h1><p className="mt-5 break-all leading-8">نسخهٔ عمومی: {r.publishedRevisionId??'منتشر نشده'}؛ ذخیرهٔ جدید نسخهٔ عمومی قبلی را عوض نمی‌کند.</p><EditorialForm command={{...command,operation:'save-record'}} definition={r.definition} label="ذخیرهٔ نسخهٔ تازه"/><EditorialForm command={{...command,operation:'publish-record'}} label="انتشار نسخهٔ جاری" help="ارزیابی و نشان: فقط خود الی. پس از تغییر پیش‌نویس، ابتدا نسخهٔ تازه را باز کنید؛ تأیید فرم قدیمی رد می‌شود."/><EditorialForm command={{...command,operation:'archive-record'}} label="خارج‌کردن از انتشار" help="تاریخچه حذف نمی‌شود؛ نشان وابسته به ارزیابی خارج‌شده نیز در خروجی عمومی پنهان می‌شود."/><h2 className="mt-8 text-xl font-bold">تاریخچهٔ تغییرناپذیر (۳۰ نسخهٔ آخر)</h2><ul>{r.revisions.map(v=><li key={v.id} className="mt-3 break-all">نسخه {v.version} — {v.state} — {v.id} — {v.createdAt.toISOString()}</li>)}</ul></main>;
}
