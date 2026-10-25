import Link from 'next/link';
import {notFound} from 'next/navigation';
import {db} from '../../../../lib/db';
import {PublishedPartners} from '../../../../modules/partners/infrastructure/published';
import {PartnerShell} from '../../../../components/partners/shared';
import {channelLabels} from '../../../../modules/partners/application/form-state';
export const dynamic='force-dynamic';
export default async function PartnerPublic({params}:{params:Promise<{slug:string}>}){
 const reader=new PublishedPartners(db),profile=await reader.readPartnerPublic((await params).slug);if(!profile)notFound();const sections=await Promise.all(profile.channels.map(async channel=>({channel,...await reader.readPartnerListings(profile.slug,channel)})));
 return <PartnerShell title={profile.businessName}><section className="surface-card my-7 p-7"><p className="whitespace-pre-wrap leading-9">{profile.description}</p><p className="my-5">{profile.country} / {profile.province} / {profile.city}</p><p className="text-sm leading-8">معرفی منتشرشده پس از تأیید همکاری؛ این تأیید به معنی تست همهٔ محصولات، اعطای نشان یا رتبهٔ عملکرد نیست.</p><div className="mt-5 flex flex-wrap gap-5">{profile.links.map((href,i)=><a key={href} className="underline" href={href} target="_blank" rel="noopener noreferrer">لینک عمومی همکار {i+1}</a>)}</div></section><p className="my-8">شاخص عملکرد و رتبه‌بندی: هنوز داده و سیاست فعال کافی وجود ندارد.</p>{sections.map(s=><section key={s.channel} className="my-10"><h2 className="mb-5 text-2xl font-bold">{channelLabels[s.channel]}</h2>{!s.items.length?<p role="status">عرضهٔ مصوب و قابل نمایش در این بخش وجود ندارد.</p>:<ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{s.items.map(item=><li key={item.listingId} className="surface-card min-w-0 p-6"><Link href={item.href} className="font-bold underline">{item.title}</Link><p className="mt-4 text-sm">خرید تحت حمایت پس از تکمیل گردش سفارش فعال می‌شود.</p></li>)}</ul>}{s.total>s.items.length&&<p className="mt-4">نمایش {s.items.length} عرضه از {s.total} عرضهٔ مصوب.</p>}</section>)}</PartnerShell>;
}
