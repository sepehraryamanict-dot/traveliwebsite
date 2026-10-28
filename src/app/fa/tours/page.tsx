import {TourHero} from '../../../components/tours/tour-hero';
import {TopProviders} from '../../../components/partners/top-providers';
import {CooperationCTA} from '../../../components/partners/shared';
import {TourDirectory} from '../../../components/tours/tour-directory';
import {parseTourQuery} from '../../../modules/tours/domain/validation';
import {buildTourSections} from '../../../modules/tours/domain/discovery';
import {readPublishedTours} from '../../../modules/tours/infrastructure/published';
import { pageMetadata } from '../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:Props){const q=await searchParams;return pageMetadata('/fa/tours','تور و رویداد',{filtered:Object.values(q).some(v=>v!==undefined&&v!=='')});}
export default async function Tours({searchParams}:Props){const query=parseTourQuery(await searchParams);const items=query.invalid?[]:await readPublishedTours();const sections=buildTourSections(items,query,new Date());const shown=[...new Map(sections.flatMap(s=>s.items.map(x=>[x.tour.id,x.tour] as const))).values()];return <main id="main"><TourHero/><TourDirectory query={query} sections={sections}/><TopProviders cohort="TOURS"/><CooperationCTA channel="TOURS"/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'ItemList',itemListElement:shown.map((x,i)=>({'@type':'ListItem',position:i+1,url:new URL('/fa/tours/'+x.slug,process.env.APP_URL??'http://localhost:3000').href,name:x.title}))}).replace(/</g,'\\u003c')}}/></main>;}
