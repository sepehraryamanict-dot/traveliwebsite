import {db} from '../../lib/db';
import {PartnerRankingPublic} from '../../modules/partners/performance/public';
import type {PerformanceCohort} from '../../modules/partners/performance/types';
import {ProviderResults} from './provider-results';
import {Suspense} from 'react';
type Props={cohort:PerformanceCohort;partnerId?:string};
export function TopProviders(props:Props){return <Suspense fallback={<p role="status" className="mx-auto my-10 max-w-6xl px-5">در حال بررسی ارائه‌دهندگان…</p>}><ProviderData {...props}/></Suspense>;}
async function ProviderData({cohort,partnerId}:Props){
 const scope=process.env.NODE_ENV!=='production'&&process.env.PARTNER_RANKING_TEST_SCOPE==='enabled'?'TEST_ONLY':'REAL';
 let result;
 try{result=await new PartnerRankingPublic(db,{eliUserId:process.env.ELI_APPROVER_USER_ID}).readTopProviders(cohort,{scope,partnerId});}catch{/* Repository failure must not invent a public score. */}
 if(result)return <ProviderResults result={result} cohort={cohort} showApplicationLink={false}/>;
 return <section className="mx-auto my-10 max-w-6xl px-5" aria-label="وضعیت ارائه‌دهندگان"><h2 className="text-xl font-bold">ارائه‌دهندگان تراولی</h2><p role="status" className="mt-4 leading-8">فهرست ارزیابی موقتاً در دسترس نیست؛ امتیاز تأییدنشده نمایش داده نمی‌شود.</p></section>;
}
