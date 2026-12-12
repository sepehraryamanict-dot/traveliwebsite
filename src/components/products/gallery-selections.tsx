import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { galleryCatalogHref, type GalleryFilters } from '../../modules/gallery/discovery';
import styles from './gallery-hero.module.css';

const selections = [
  { title: 'حیات وحش در قاب', location: 'طبیعت ایران', category: 'wildlife', image: '/images/gallery/selected-wildlife-v1.webp' },
  { title: 'آرامش دریاچه', location: 'چشم‌اندازهای آبی', category: 'waterscapes', image: '/images/home/editorial-lake.webp' },
  { title: 'شکوه معماری ایرانی', location: 'تاریخ و میراث فرهنگی', category: 'heritage', image: '/images/gallery/selected-heritage-v1.webp' },
] as const;

export function GallerySelections({ access }: GalleryFilters) {
  return <section className={styles.selections} aria-labelledby="gallery-selections-title">
    <div className={styles.selectionHeading}><h2 id="gallery-selections-title">منتخب الی</h2><span className={styles.rule} aria-hidden="true" /><p>قاب‌هایی از سفرهای الی</p></div>
    <div className={styles.selectionGrid}>{selections.map(item => <Link key={item.category} className={styles.photoCard} href={galleryCatalogHref({ access, category: item.category })} aria-label={`مشاهده عکس‌های ${item.title}`}>
      <Image className={styles.image} src={item.image} alt="" fill sizes="(max-width: 600px) 100vw, 33vw" />
      <div className={styles.caption}><h3>{item.title}</h3><p>{item.location}</p><span className={styles.discover}>مشاهده عکس‌ها<span className={styles.roundArrow}><ArrowLeftIcon size={18} aria-hidden="true" /></span></span></div>
    </Link>)}</div>
  </section>;
}


