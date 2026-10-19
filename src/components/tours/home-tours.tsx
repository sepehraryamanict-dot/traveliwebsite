import Link from 'next/link';
import Image from 'next/image';
import type {ContentDocument} from '../../modules/content/application/service';
import {buildTourSections} from '../../modules/tours/domain/discovery';
import {parseTourQuery} from '../../modules/tours/domain/validation';
import {tourCategories,categorySlugs} from '../../modules/tours/domain/types';
export function HomeTours({content}:{content:ContentDocument[]}){
 const tours=content.filter(x=>x.kind==='tours'&&x.publishedAt).map(x=>({id:x.id,slug:x.slug,title:x.title,body:x.body,publishedAt:x.publishedAt!,tour:x.tour??null}));
 const next=buildTourSections(tours,parseTourQuery({}),new Date()).find(x=>x.section==='upcoming')?.items.slice(0,3)??[];
 return <section className="home-tours" aria-labelledby="home-store-tours"><div className="home-container"><div className="home-tours-heading"><div><p className="tour-eyebrow">NEXT ADVENTURES</p><h2 id="home-store-tours">تور و رویداد</h2><p>سفر گاهی با یک هم‌مسیر آغاز می‌شود. برنامه‌های طبیعت‌گردی، سفرهای داخلی و خارجی و فستیوال‌ها را کشف کن.</p></div><Link href="/fa/tours" className="button-primary">کشف تور و رویداد ←</Link></div><div className="home-tours-banner"><Image src="/images/home/editorial-desert.webp" alt="تصویر مفهومی کویر؛ عکس برنامه واقعی نیست" fill sizes="(max-width: 700px) 100vw, 85vw"/><div><p>مسیر بعدی، روایت بعدی</p><Link href="/fa/tours#tour-programs">مشاهده برنامه‌ها ←</Link></div><span>تصویر مفهومی</span></div><nav className="tour-categories" aria-label="کشف دسته‌های تور">{Object.entries(tourCategories).map(([key,label])=><Link key={key} href={'/fa/tours?category='+categorySlugs[key as keyof typeof tourCategories]}>{label}</Link>)}</nav>{next.length>0?<div className="tour-grid">{next.map(({tour})=><article key={tour.id} className="tour-card"><h3><Link href={'/fa/tours/'+tour.slug}>{tour.title}</Link></h3><p>{tour.tour?.destination}</p><Link className="tour-card-link" href={'/fa/tours/'+tour.slug}>زمان‌بندی و شرایط برنامه ←</Link></article>)}</div>:<p className="text-sm text-muted">برنامه‌های پیش‌رو پس از تأیید و انتشار اینجا نمایش داده می‌شوند.</p>}</div></section>;
}
