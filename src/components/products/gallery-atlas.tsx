'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {DestinationMap} from '../destinations/destination-map';
import type {DestinationMarker} from '../../modules/destinations/infrastructure/published';
import type {PublicMapConfig} from '../../modules/destinations/map-config';
import type {loadGalleryExperience} from '../../modules/gallery/catalog-reader';
import {catalogHref,type CatalogQuery} from '../../modules/gallery/catalog-domain';
import styles from './gallery-page.module.css';
type Destination=NonNullable<Awaited<ReturnType<typeof loadGalleryExperience>>>['destinations'][number];
export function GalleryAtlas({destinations,query,config,full=false}:{destinations:Destination[];query:CatalogQuery;config:PublicMapConfig;full?:boolean}){
 const markers=destinations.flatMap(d=>d.location.mode==='HIDDEN'?[]:[{id:d.id,title:d.title,href:d.href,point:d.location.point,approximate:d.location.mode==='APPROXIMATE'}]);
 const path=full?'/fa/visual-atlas':'/fa/gallery';
 return <section id="gallery-atlas" className={styles.atlas} aria-labelledby="gallery-atlas-title"><div className={styles.atlasIntro}><span className={styles.kicker}>عکس‌ها را از روی نقشه کشف کنید</span><h2 id="gallery-atlas-title">هر قاب،<br/>آغاز یک سفر</h2><p>از یک مقصد شروع کنید؛ عکس‌ها و روایت‌های همان سرزمین را ببینید و مسیر نگاهتان را ادامه دهید.</p><Link className={styles.lightButton} href={catalogHref(query,'/fa/visual-atlas','gallery-atlas')}>{full?'مرور اطلس تصویری':'ورود به اطلس تصویری'}</Link>{full&&<Link className={styles.textLink} href={catalogHref(query)}>بازگشت به عکس‌های گالری</Link>}</div><div className={styles.atlasMap}>
 {markers.length?<AtlasMap markers={markers} query={query} path={path} full={full} config={config}/>:<div className={styles.atlasEmpty}><svg viewBox="0 0 800 460" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="currentColor" strokeWidth="1.2">{[0,1,2,3,4,5,6,7,8].map(i=><path key={i} d={`M${-120+i*35} 470 C${50+i*30} ${200-i*12}, ${450-i*20} ${600-i*44}, ${850-i*25} -40`}/>)}</g></svg><div><h3>اطلس تصویری</h3><p>مقصدهای دارای عکس منتشرشده، پس از تأیید موقعیت در این بخش ظاهر می‌شوند.</p><Link href="/fa/destinations?view=map">تا آن زمان، نقشهٔ مقصدها را کشف کنید</Link></div></div>}
 {!!destinations.length&&<nav className={styles.atlasDestinations} aria-label="مقصدهای اطلس تصویری">{destinations.slice(0,6).map(d=><Link key={d.id} aria-current={query.destination===d.id?'page':undefined} href={catalogHref({...query,destination:d.id,page:1},path,full?'atlas-results':'gallery-catalog')}>{d.title} <span>{d.count.toLocaleString('fa-IR')} عکس</span></Link>)}</nav>}
 </div></section>;
}

function AtlasMap({markers,query,path,full,config}:{markers:DestinationMarker[];query:CatalogQuery;path:string;full:boolean;config:PublicMapConfig}){
 const router=useRouter();return <DestinationMap markers={markers} selectedId={query.destination??null} onSelect={id=>router.push(catalogHref({...query,destination:id,page:1},path,full?'atlas-results':'gallery-catalog'))} config={config}/>;
}
