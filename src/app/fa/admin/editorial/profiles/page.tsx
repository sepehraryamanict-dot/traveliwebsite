import Link from 'next/link';
import {requireEditorial} from '../guard';
import {editorialRepository} from '../../../../../modules/ratings/editorial-runtime';
import {db} from '../../../../../lib/db';
import {EditorialForm} from '../../../../../components/ratings/editorial-form';
export const dynamic='force-dynamic';
export default async function Profiles(){
 const actor=await requireEditorial(),rows=await editorialRepository.adminProfiles(actor.id),categories=await db.productCategory.findMany({where:{storefront:{in:['TRAVEL_SHOP','SOUVENIR_SHOP']}},orderBy:{name:'asc'}});
 return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">پروفایل‌های معیار ارزیابی</h1><p className="mt-5 leading-8">برای هر دسته یک پروفایل پایدار وجود دارد؛ نسخه‌های آن تغییرناپذیرند. مجموع وزن معیارهای فعال باید ۱۰۰ باشد. مقدار پوشش پیشنهادی سند ۸۰ است و در هر پروفایل تنظیم می‌شود؛ هیچ وزن تجاری فرضی ثبت نشده است.</p><ul>{rows.map(r=><li key={r.id} className="mt-3"><Link className="underline" href={'/fa/admin/editorial/profiles/'+r.id}>{r.id} — نسخه {r.version}</Link></li>)}</ul><EditorialForm command={{operation:'save-profile',id:null,version:0}} label="ساخت پیش‌نویس پروفایل" definition={{categoryId:'',title:'',coverageThreshold:80,criteria:[]}} help="criteria: آرایهٔ معیارها با id یکتا (حروف کوچک انگلیسی و خط تیره)، label، weight درصد صحیح، active، mandatory، critical. معیار حیاتی یا اجباری N/A نمی‌پذیرد."/><h2 className="mt-8 text-xl font-bold">شناسهٔ دسته‌های قابل استفاده</h2><ul>{categories.map(c=><li key={c.id} className="mt-3 break-all">{c.name} — {c.storefront} — {c.id}</li>)}</ul></main>;
}
