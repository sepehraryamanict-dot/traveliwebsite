import Link from 'next/link';
import {LockKeyIcon} from '@phosphor-icons/react/dist/ssr/LockKey';
import type {galleryItems} from '../../modules/gallery/service';
import type {CatalogPhoto} from '../../modules/gallery/catalog-reader';
import {galleryAccessLabels} from '../../modules/gallery/discovery';
import {GalleryPreview} from './gallery-preview';
import styles from './gallery-hero.module.css';
import experience from './gallery-experience.module.css';
type Item=Awaited<ReturnType<typeof galleryItems>>[number]|CatalogPhoto;
export function GalleryPhotoCard({item,hasOffer=false}:{item:Item;hasOffer?:boolean}){
 const href=`/fa/gallery/${encodeURIComponent(item.id)}`;const mediaUrl='mediaUrl'in item?item.mediaUrl:undefined;
 return <article id={`gallery-${item.id}`} className={styles.catalogCard}>
 {mediaUrl?<GalleryPreview src={mediaUrl} title={item.title} detailHref={href}/>:<div className={styles.catalogPhoto}><LockKeyIcon className={styles.lock} size={38} aria-hidden="true"/><div className={styles.caption}><h3>{item.title}</h3><p>{item.locked?'قفل شده':'پیش‌نمایش در دسترس نیست'}</p></div></div>}
 {mediaUrl&&<h3 className={experience.cardTitle}><Link href={href}>{item.title}</Link></h3>}
 <div className={styles.catalogBody}>{'access'in item&&<p>{galleryAccessLabels[item.access]}{item.categoryName?' · '+item.categoryName:''}</p>}<p>{item.publicPreview}</p>{item.locked&&<><p>نمایش این اثر به دسترسی عضویت نیاز دارد.</p><Link href="/fa/plans">مشاهده طرح‌های عضویت</Link></>}<div><Link href={href}>مشاهده جزئیات عکس</Link></div>{hasOffer&&<div><Link href={href}>دیدن شرایط و خرید مجوز عکس</Link></div>}</div></article>;
}
