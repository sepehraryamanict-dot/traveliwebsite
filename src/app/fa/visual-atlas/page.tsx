import Link from 'next/link';
import {viewerId} from '../../../lib/auth/viewer';
import {catalogQuery} from '../../../modules/gallery/catalog-domain';
import {loadGalleryExperience} from '../../../modules/gallery/catalog-reader';
import {readMapConfig} from '../../../modules/destinations/map-config';
import {GalleryAtlas} from '../../../components/products/gallery-atlas';
import {GalleryPhotoCard} from '../../../components/products/gallery-photo-card';
import {GalleryDiscovery,GalleryPagination} from '../../../components/products/gallery-discovery';
import styles from '../../../components/products/gallery-page.module.css';
export const dynamic='force-dynamic';
export const metadata={title:'اطلس تصویری | تراولی',description:'کشف عکس‌های منتشرشده بر اساس مقصدهای تأییدشده',alternates:{canonical:'/fa/visual-atlas'},robots:{index:false,follow:true}};
export default async function VisualAtlas({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=catalogQuery(await searchParams),data=await loadGalleryExperience(await viewerId(),query);
 return <main id="main" className={styles.page}><GalleryAtlas destinations={data?.destinations??[]} query={query} config={readMapConfig()} full/><section id="atlas-results" className={styles.section}><h1 className="text-3xl font-bold">عکس‌ها در اطلس تصویری</h1><GalleryDiscovery query={query} data={data} path="/fa/visual-atlas"/>{query.invalid?<p role="alert">فیلترها معتبر نیستند.</p>:data?.result.items.length?<div className={styles.grid}>{data.result.items.map(item=><GalleryPhotoCard key={item.id} item={item}/>)}</div>:<div className={styles.empty} role="status"><h2>برای این انتخاب، عکسی منتشر نشده است</h2><p>موقعیت عکس‌ها فقط بر اساس مقصدهای تأییدشده نمایش داده می‌شود.</p><Link href="/fa/destinations?view=map">باز کردن نقشهٔ مقصدها</Link></div>}{data&&<GalleryPagination query={query} total={data.result.total} path="/fa/visual-atlas"/>}</section></main>;
}
