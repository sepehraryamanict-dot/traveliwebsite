import Link from 'next/link';
import {notFound} from 'next/navigation';
import {db} from '../../../../lib/db';
import {PublishedPartners} from '../../../../modules/partners/infrastructure/published';
import {PartnerShell,PartnerPager,safePage} from '../../../../components/partners/shared';
import {channelLabels} from '../../../../modules/partners/application/form-state';
import {TopProviders} from '../../../../components/partners/top-providers';
export const dynamic='force-dynamic';
export default async function PartnerPublic({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const reader=new PublishedPartners(db),profile=await reader.readPartnerPublic((await params).slug);if(!profile)notFound();const raw=await searchParams,query=Object.fromEntries(profile.channels.map(channel=>[channel+'Page',String(safePage(raw[channel+'Page']))]));const sections=await Promise.all(profile.channels.map(async channel=>({channel,...await reader.readPartnerListings(profile.slug,channel,{page:Number(query[channel+'Page'])})})));
 const performance=profile.channels.map(channel=><TopProviders key={channel} cohort={channel} partnerId={profile.id}/>);
 return <PartnerShell title={profile.businessName}>
  <section className="surface-card my-7 p-7"><p className="whitespace-pre-wrap leading-9">{profile.description}</p><p className="my-5">{profile.country} / {profile.province} / {profile.city}</p><p className="text-sm leading-8">معرفی منتشرشده پس از تأیید همکاری؛ این تأیید به معنی تست همهٔ محصولات، اعطای نشان یا رتبهٔ عملکرد نیست.</p><div className="mt-5 flex flex-wrap gap-5">{profile.links.map((href,i)=><a key={href} className="underline" href={href} target="_blank" rel="noopener noreferrer">لینک عمومی همکار {i+1}</a>)}</div></section>
  {performance}
  {sections.map(s=><section key={s.channel} className="my-10"><h2 className="mb-5 text-2xl font-bold">{channelLabels[s.channel]}</h2>{!s.items.length?<p role="status">عرضهٔ مصوب و قابل نمایش در این بخش وجود ندارد.</p>:<ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{s.items.map(item=><li key={item.listingId} className="surface-card min-w-0 p-6"><Link href={item.href} className="font-bold underline">{item.title}</Link><p className="mt-4 text-sm">شرایط موجودی، خرید یا استعلام را در صفحه عرضه بررسی کنید.</p></li>)}</ul>}<PartnerPager base={`/fa/partners/${profile.slug}`} page={s.page} total={s.total} pageKey={s.channel+'Page'} query={query} label={`صفحات ${channelLabels[s.channel]}`}/></section>)}
 </PartnerShell>;
}
