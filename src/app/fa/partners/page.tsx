import {db} from '../../../lib/db';
import {PartnerRankingPublic} from '../../../modules/partners/performance/public';
import {partnerChannelInput} from '../../../modules/partners/domain/publication';
import {channelLabels} from '../../../modules/partners/application/form-state';
import {PartnerShell,PartnerPager,safePage} from '../../../components/partners/shared';
import {ProviderResults} from '../../../components/partners/provider-results';
export const dynamic='force-dynamic';export const metadata={title:'ارائه‌دهندگان تراولی'};
export default async function Providers({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams,parsed=partnerChannelInput.safeParse(q.channel??'TRAVEL_SHOP'),channel=parsed.success?parsed.data:'TRAVEL_SHOP',page=safePage(q.page),scope=process.env.NODE_ENV!=='production'&&process.env.PARTNER_RANKING_TEST_SCOPE==='enabled'?'TEST_ONLY':'REAL';
 const result=await new PartnerRankingPublic(db,{eliUserId:process.env.ELI_APPROVER_USER_ID}).readTopProviders(channel,{page,limit:12,scope});
 return <PartnerShell title="ارائه‌دهندگان تراولی"><form className="my-5 flex flex-wrap items-end gap-4" action="/fa/partners"><label>حوزه فعالیت<select className="field-input mt-2" name="channel" defaultValue={channel}>{Object.entries(channelLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button className="button-primary">اعمال حوزه</button></form>{!parsed.success&&<p role="status">حوزه نامعتبر بود؛ تجهیزات سفر نمایش داده می‌شود.</p>}<ProviderResults result={result} cohort={channel}/><PartnerPager base="/fa/partners" page={page} total={result.total} limit={12} query={{channel}} label="صفحات ارائه‌دهندگان"/></PartnerShell>;
}
