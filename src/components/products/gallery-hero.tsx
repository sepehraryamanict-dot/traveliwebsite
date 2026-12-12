import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { galleryCatalogHref, type GalleryFilters, type GalleryAccess } from '../../modules/gallery/discovery';
import styles from './gallery-hero.module.css';

const collections = [
  { title: 'سواحل خلیج فارس', region: 'جنوب ایران', category: 'coast', image: '/images/gallery/gulf-coast-v1.webp', position: 'center' },
  { title: 'کویر لوت', region: 'شرق ایران', category: 'desert', image: '/images/gallery/lut-desert-v1.webp', position: 'center' },
  { title: 'جنگل‌های کاسپین', region: 'شمال ایران', category: 'nature', image: '/images/gallery/caspian-forest-v1.webp', position: 'center' },
] as const;
const accessOptions: [GalleryAccess, string][] = [['public', 'عمومی'], ['exclusive', 'اختصاصی'], ['vip', 'VIP']];

export function GalleryHero({ access, category, q }: GalleryFilters) {
  return <section className={styles.exhibition} aria-label="روایت‌های تصویری الی" dir="ltr">
    {collections.map(collection => <Link key={collection.category} className={styles.collection} href={galleryCatalogHref({ access, category: collection.category, q })} dir="rtl" aria-label={`کشف مجموعه ${collection.title}`}>
      <Image className={styles.image} src={collection.image} alt="" fill sizes="(max-width: 700px) 55vw, (max-width: 1100px) 40vw, 36vw" preload style={{ objectPosition: collection.position }} />
      <div className={styles.caption}>
        <h2>{collection.title}</h2><p>{collection.region}</p>
        <span className={styles.discover}>کشف مجموعه<span className={styles.roundArrow}><ArrowLeftIcon size={19} aria-hidden="true" /></span></span>
      </div>
    </Link>)}
    <div className={styles.story} dir="rtl">
      <div className={styles.introduction}>
        <h1 id="gallery-title">ایران، از نگاه الی</h1>
        <span className={styles.rule} aria-hidden="true" />
        <p>مجموعه‌ای از روایت‌های تصویری الی<br />از سفر به سرزمین‌ها، آدم‌ها و طبیعت ایران.</p>
        <nav className={styles.access} aria-label="سطح عضویت عکس‌ها">
          {accessOptions.map(([value, label]) => <Link key={value} href={galleryCatalogHref({ access: value, category, q })} aria-label={`عکس‌های ${label}`} aria-current={access === value ? 'page' : undefined}>{label}</Link>)}
        </nav>
      </div>
      <div className={styles.portrait} aria-hidden="true"><Image src="/images/gallery/eli-sunset-v1.webp" alt="" fill sizes="(max-width: 700px) 100vw, 29vw" className={styles.portraitImage} preload /></div>
    </div>
  </section>;
}
