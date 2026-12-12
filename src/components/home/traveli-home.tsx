import { HomeHeroSlideshow } from './home-hero-slideshow';
import type { HomeCardCopy } from './home-card-defaults';
import Image from 'next/image';
import {HomeShortcuts} from './home-shortcuts';
import {HomeContact} from './home-contact';
import {HomeFanClub} from './home-fan-club';
import {HomeGear} from './home-gear';
import {HomeHeroPreferences} from './home-hero-preferences';
import {HomeStays} from './home-stays';
import { HomeGallery } from './home-gallery';
import { HomeJeweli } from './home-jeweli';
import {HomeSouvenirs} from './home-souvenirs';
import Link from 'next/link';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {HomeTours} from '../tours/home-tours';
import type { ContentDocument } from '../../modules/content/application/service';

const creatorStories = [
  {
    title: 'روایت سفر',
    label: 'از دفتر سفر الی',
    description: 'قصه‌های مسیر',
    href: '/fa/journeys',
    image: '/images/home/editorial-lake.webp',
    action: 'کشف روایت‌های سفر',
    featured: false,
  },
  {
    title: 'پیشنهاد سفر',
    label: 'انتخاب الی',
    description: 'برای تجربهٔ بعدی تو',
    href: '/fa/tours',
    image: '/images/home/editorial-desert.webp',
    action: 'دیدن پیشنهاد',
    featured: true,
  },
  {
    title: 'مسیر بعدی کجاست؟',
    label: 'مقاصد و نقشه',
    description: '',
    href: '/fa/destinations',
    image: '/images/home/hero-stays.webp',
    action: 'انتخاب مقصد و نقشه',
    featured: false,
  },
] as const;

export function TraveliHome({ content, cardCopy }: { content: ContentDocument[]; cardCopy?: HomeCardCopy[] }) {
  return <main id="main" className="traveli-home">
    <section className="home-hero" aria-labelledby="home-title">
      <HomeHeroSlideshow />
      <div className="home-hero-shade" aria-hidden="true" />
      <div className="home-container home-hero-inner"><div className="home-hero-copy"><h1 id="home-title">هر سفر، آغاز یک روایت</h1><p className="home-hero-description">جهان را از دریچهٔ سفرها، تجربه‌ها و داستان‌های تازه کشف کنید.</p><div className="home-hero-actions"><a href="#discover-traveli" className="home-hero-primary">شروع کشف</a><Link href="/fa/gallery" className="home-hero-secondary"><span>مشاهده گالری</span><ArrowLeftIcon size={21} weight="bold" aria-hidden="true" /></Link></div></div></div>
    </section>
    <section id="discover-traveli" className="home-container home-creator" aria-labelledby="home-creator-title">
      <div className="home-creator-toolbar">
      <HomeHeroPreferences />
      <header className="home-creator-heading">
        <span className="home-creator-avatar"><Image src="/images/home/eli-profile.jpg" alt="الی" width={176} height={176} sizes="(max-width: 600px) 128px, 176px" /></span>
        <div>
          <h2 id="home-creator-title">از نگاه الی</h2>
          <p>روایت، پیشنهاد و کشف مقصد</p>
        </div>
      </header>
      </div>
      <div className="home-creator-grid">
        {creatorStories.map(story => (
          <article key={story.href} className="home-story">
            <Image className="home-creator-photo" src={story.image} alt="تصویر مفهومی برای الهام سفر" fill sizes="(max-width: 700px) 100vw, (max-width: 1000px) 33vw, 40vw" />
            <span className="home-creator-caption">تصویر مفهومی</span>
            <div className="home-creator-copy">
              <p className="home-creator-label">{story.label}</p>
              <h3><Link href={story.href}>{story.title}</Link></h3>
              <p className="home-creator-description">{story.description}</p>
              <Link href={story.href} className="home-creator-action" aria-label={story.action}>
                {story.featured && <span>{story.action}</span>}
                <ArrowLeftIcon size={24} aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
    <HomeShortcuts copy={cardCopy} />
    <div className="home-store-sections">
      <HomeGear />
      <HomeStays />
      <HomeSouvenirs />
      <HomeTours content={content} />
      <HomeGallery />
      <HomeJeweli />
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'TRAVELI', url: `${process.env.APP_URL ?? 'http://localhost:3000'}/fa`, inLanguage: 'fa' }).replace(/</g, '\\u003c') }} />
    <HomeFanClub />
    <HomeContact />
  </main>;
}
