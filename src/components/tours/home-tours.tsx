import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {MountainsIcon} from '@phosphor-icons/react/dist/ssr/Mountains';
import {MapTrifoldIcon} from '@phosphor-icons/react/dist/ssr/MapTrifold';
import {GlobeHemisphereEastIcon} from '@phosphor-icons/react/dist/ssr/GlobeHemisphereEast';
import {CalendarStarIcon} from '@phosphor-icons/react/dist/ssr/CalendarStar';
import {HomeToursScene} from './home-tours-scene';
import type {ContentDocument} from '../../modules/content/application/service';
import {buildTourSections} from '../../modules/tours/domain/discovery';
import {parseTourQuery} from '../../modules/tours/domain/validation';
const categories = [['nature','تور طبیعت‌گردی',MountainsIcon],['domestic','تور داخلی',MapTrifoldIcon],['international','تور خارجی',GlobeHemisphereEastIcon],['festival-event','فستیوال و رویداد',CalendarStarIcon]] as const;
export function HomeTours({content}:{content:ContentDocument[]}){
 const tours=content.filter(x=>x.kind==='tours'&&x.publishedAt).map(x=>({id:x.id,slug:x.slug,title:x.title,body:x.body,publishedAt:x.publishedAt!,tour:x.tour??null}));
 const next=buildTourSections(tours,parseTourQuery({}),new Date()).find(x=>x.section==='upcoming')?.items.slice(0,3)??[];
 return <section className="home-tours home-tours-illustrated" aria-labelledby="home-store-tours">
  <div className="home-tours-stage"><div className="home-tours-intro"><h2 id="home-store-tours">تور و رویداد</h2><Link href="/fa/tours" className="home-tours-discover">کشف تور و رویداد<span><ArrowLeftIcon size={22} aria-hidden="true"/></span></Link></div><HomeToursScene/></div>
  <nav className="home-tours-category-links" aria-label="کشف دسته‌های تور">{categories.map(([slug,label,Icon])=><Link key={slug} href={`/fa/tours?category=${slug}#tour-programs`}><Icon size={42} aria-hidden="true"/><span>{label}</span></Link>)}</nav>
  {next.length>0&&<div className="home-container"><div className="tour-grid">{next.map(({tour})=><article key={tour.id} className="tour-card"><h3><Link href={'/fa/tours/'+tour.slug}>{tour.title}</Link></h3><p>{tour.tour?.destination}</p><Link className="tour-card-link" href={'/fa/tours/'+tour.slug}>زمان‌بندی و شرایط برنامه ←</Link></article>)}</div></div>}</section>;
}
