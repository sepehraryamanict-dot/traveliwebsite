import Image from 'next/image';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import Link from 'next/link';
import {parseDestinationQuery} from '../../../modules/destinations/domain/discovery';
import {discoverDestinations,readDestinationIndex} from '../../../modules/destinations/infrastructure/published';
import {readMapConfig} from '../../../modules/destinations/map-config';
import {DestinationExplorer} from '../../../components/destinations/destination-explorer';
import {DestinationSearch} from '../../../components/destinations/destination-search';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:Props){const query=await searchParams;return {title:'مقاصد سفر و نقشه | تراولی',description:'کشف مقاصد ایران و جهان؛ شهرها، جاذبه‌ها و محتوای مرتبط سفر',alternates:{canonical:'/fa/destinations'},robots:Object.keys(query).length?{index:false,follow:true}:{index:true,follow:true}};}
export default async function Destinations({searchParams}:Props){const now=new Date(),raw=await searchParams,query=parseDestinationQuery(raw,now);let discovery,places;try{[discovery,places]=await Promise.all([discoverDestinations(query,now),readDestinationIndex()]);}catch{return <main className="destinations-page"><h1>مقاصد سفر</h1><p role="alert">دریافت مقاصد موقتاً ممکن نیست؛ این وضعیت به معنی نبود مقصد نیست.</p><Link href="/fa/destinations">تلاش دوباره</Link></main>;}
 return <main className="destinations-page"><section className="destination-hero destination-hero--eli" aria-labelledby="destination-title">
      <Image
        className="destination-hero-image"
        src="/images/destinations/hero-eli-camper-v5.webp"
        alt="تصویرسازی الی با نقشه در کنار کمپر مجهز، در جاده‌ای میان دشت باز"
        width={1660}
        height={948}
        sizes="(max-width: 1440px) 100vw, 1320px"
        preload
      />
      <div className="destination-hero-copy">
        <h1 id="destination-title">سفر بعدی‌ات از کجا شروع می‌شود؟</h1>
        <p>مقاصد ایران و جهان را کشف کن؛ از جاذبه‌ها تا اقامتگاه، سوغات و روایت‌های هر شهر.</p>
        <div className="destination-hero-actions">
          <Link className="destination-hero-primary" href="/fa/destinations?view=map">کشف روی نقشه<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
          <a className="destination-hero-secondary" href="#destination-search">جست‌وجوی مقصد</a>
        </div>
        <small className="destination-hero-credit">تصویرسازی با هوش مصنوعی بر اساس عکس‌های الی</small>
      </div>
    </section>{process.env.NODE_ENV!=='production'&&process.env.TRAVELI_DESTINATION_PREVIEW==='1'&&<aside role="note" className="destination-empty mt-6">پیش‌نمایش محلی با داده نمونه؛ تصویرها مفهومی‌اند. نمونه‌ها و انتخاب‌های تحریریه، تضمین دسترسی، ایمنی یا برنامه قطعی سفر نیستند.</aside>}<DestinationSearch key={"search:"+JSON.stringify(query)} query={query} places={places.map(({kind,primaryPlaceId,title,href,geography})=>({kind,primaryPlaceId,title,href,geography}))}/>{discovery.invalid?<div role="alert" className="destination-empty">فیلترها نامعتبر یا ناسازگارند؛ کشور، استان و شهر را دوباره انتخاب کنید.</div>:<DestinationExplorer key={"explorer:"+JSON.stringify(query)} discovery={discovery} query={query} mapConfig={readMapConfig()} overview={!query.q&&!query.country&&!query.region&&!query.city&&!query.category&&!query.season&&!query.bounds&&query.page===1&&!raw.view}/>}</main>;}
