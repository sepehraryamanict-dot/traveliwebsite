import Link from 'next/link';
import {GalleryHero} from '../../../components/products/gallery-hero';
import {GalleryToolbar} from '../../../components/products/gallery-toolbar';
import {GallerySelections} from '../../../components/products/gallery-selections';
import {GalleryActiveFilters} from '../../../components/products/gallery-active-filters';
import {GalleryPhotoCard} from '../../../components/products/gallery-photo-card';
import {GalleryAtlas} from '../../../components/products/gallery-atlas';
import {GalleryCollections,GalleryCurated,GalleryTopics,GalleryDestinations,GalleryStories,GalleryLatest,GalleryMembership,GalleryFinal} from '../../../components/products/gallery-sections';
import {GalleryDiscovery,GalleryPagination} from '../../../components/products/gallery-discovery';
import {viewerId} from '../../../lib/auth/viewer';
import {galleryItems} from '../../../modules/gallery/service';
import {pageMetadata} from '../../../modules/seo/metadata';
import {photoOfferReader} from '../../../modules/commerce/infrastructure/photo-runtime';
import {parseGalleryQuery,galleryAccessLabels,searchGalleryItems} from '../../../modules/gallery/discovery';
import {galleryCategories,isGalleryCategory} from '../../../modules/gallery/categories';
import {loadGalleryExperience} from '../../../modules/gallery/catalog-reader';
import {catalogQuery} from '../../../modules/gallery/catalog-domain';
import {readMapConfig} from '../../../modules/destinations/map-config';
import styles from '../../../components/products/gallery-hero.module.css';
import pageStyles from '../../../components/products/gallery-page.module.css';
export type GalleryProps={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:GalleryProps){const query=catalogQuery(await searchParams);const title=query.access?galleryAccessLabels[query.access]:'گالری سفر';const description='روایت‌های تصویری الی؛ کشف عکس‌ها، مجموعه‌ها و مقصدهای عکاسی تراولی.';return {...pageMetadata('/fa/gallery',title,{filtered:query.invalid||!!query.access||!!query.category||!!query.q||!!query.destination||!!query.tag||query.page>1}),description,openGraph:{title,description,url:'/fa/gallery',type:'website' as const}};}
export const dynamic='force-dynamic';
export default async function Gallery({searchParams}:GalleryProps){
 const raw=await searchParams,query=catalogQuery(raw),legacy=parseGalleryQuery(raw),userId=await viewerId();
 const data=await loadGalleryExperience(userId,query);const legacyAvailable=legacy.invalid?[]:await galleryItems(userId,legacy.access,legacy.category);
 const legacyItems=searchGalleryItems(legacyAvailable,legacy.q??'');
 const plain=!query.category&&!query.q&&!query.destination&&!query.tag&&!query.invalid;
 const catalogOnly=query.page>1||!!raw.sort||!!query.destination||!!query.tag||!isGalleryCategory(query.category)&&!!query.category;
 const usingCatalog=!!data&&(data.result.total>0||catalogOnly);
 const items=usingCatalog?data!.result.items:legacyItems;
 const archive=usingCatalog&&!catalogOnly?legacyItems:[];
 const total=data?.result.total?data.result.total:items.length;
 const offers=new Set((query.invalid?[]:await photoOfferReader.publicList()).map(offer=>offer.galleryItemId));
 const heading=data?.categories.find(c=>c.slug===query.category)?.name??(legacy.category?galleryCategories[legacy.category]:query.access?galleryAccessLabels[query.access]:query.q?'نتیجه جست‌وجو':'همه تصاویر');
 return <main id="main" className={pageStyles.page}>
 <GalleryHero access={query.access} category={isGalleryCategory(query.category)?query.category:undefined} q={query.q}/>
 <GalleryToolbar access={query.access} category={isGalleryCategory(query.category)?query.category:undefined} q={query.q}/>
 {plain&&<><GallerySelections access={query.access}/><GalleryAtlas destinations={data?.destinations??[]} query={query} config={readMapConfig()}/><GalleryCollections/><GalleryCurated data={data}/><GalleryTopics data={data} query={query}/><div className={pageStyles.tint}><GalleryDestinations data={data} query={query}/></div></>}
 <section id="gallery-catalog" aria-label="مجموعه تصاویر گالری" className={styles.catalog}>
 <div className={styles.catalogHeading}><h2>{heading}</h2>{(query.access||query.category||query.q||query.destination||query.tag)&&<Link className={styles.reset} href="/fa/gallery#gallery-catalog">نمایش همه تصاویر</Link>}</div>
 {data&&<GalleryDiscovery query={query} data={data}/>} {!query.invalid&&<GalleryActiveFilters filters={legacy} count={total}/>}
 {query.q&&<p>جست‌وجو برای «{query.q}»</p>}
 {query.invalid?<p role="alert" className={styles.status}>فیلتر گالری معتبر نیست. <Link href="/fa/gallery">نمایش همه تصاویر</Link></p>:items.length===0?<p role="status" className={styles.status}>هنوز تصویری برای این انتخاب پیدا نشد. <Link href="/fa/gallery">نمایش همه تصاویر</Link></p>:null}
 {!query.invalid&&<div className={styles.catalogGrid}>{items.map(item=><GalleryPhotoCard key={item.id} item={item} hasOffer={offers.has(item.id)}/>)}</div>}
 {data&&<GalleryPagination query={query} total={data.result.total}/>}
 {!!archive.length&&<section className="mt-12" aria-label="آرشیو پیشین گالری"><h3 className="text-2xl font-bold">از آرشیو پیشین گالری</h3><div className={styles.catalogGrid}>{archive.map(item=><GalleryPhotoCard key={item.id} item={item} hasOffer={offers.has(item.id)}/>)}</div></section>}
 </section>
 {plain&&<><GalleryStories data={data}/><GalleryLatest data={data}/><GalleryMembership/><GalleryFinal/></>}
 </main>;
}
