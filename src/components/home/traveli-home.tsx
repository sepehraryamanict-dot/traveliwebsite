import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import { GiftIcon } from '@phosphor-icons/react/dist/ssr/Gift';
import { BackpackIcon } from '@phosphor-icons/react/dist/ssr/Backpack';
import { SparkleIcon } from '@phosphor-icons/react/dist/ssr/Sparkle';
import { HouseLineIcon } from '@phosphor-icons/react/dist/ssr/HouseLine';
import {HomeTours} from '../tours/home-tours';
import type { ContentDocument } from '../../modules/content/application/service';
import { contentPublicPath } from '../../modules/content/domain/pages';

const shops = [
  { title: 'تجهیزات سفر', href: '/fa/travel-shop', image: 'store-gear', accent: 'gear', Icon: BackpackIcon, copy: 'همراه‌های کاربردی برای مسیرها و تجربه‌های تازه.' },
  { title: 'سوغات', href: '/fa/souvenirs', image: 'store-souvenirs', accent: 'souvenirs', Icon: GiftIcon, copy: 'یادگاری‌هایی از مقصد، فرهنگ و دست‌های سازنده.' },
  { title: 'گالری سفر', href: '/fa/gallery', image: 'hero-gallery', accent: 'gallery', Icon: SparkleIcon, copy: 'روایت‌های تصویری سفر را ببینید و جهان را از دریچه‌ای تازه کشف کنید.' },
  { title: 'تور و رویداد', href: '/fa/tours', image: 'editorial-desert', accent: 'tours', Icon: BackpackIcon, copy: 'برنامه‌های سفر و رویدادها' },
  { title: 'اقامتگاه‌ها', href: '/fa/stays', image: 'hero-stays', accent: 'stays', Icon: HouseLineIcon, copy: 'جایی برای ماندن و فرصتی برای کشف؛ اقامتگاه‌ها، امکانات و شرایطشان را آگاهانه بشناسید.' },
  { title: 'جوولی', href: '/fa/jeweli', image: 'store-jeweli', accent: 'jeweli', Icon: SparkleIcon, copy: 'جزئیات کوچک برای همراهی با روایت‌های بزرگ سفر.' },
];

export function TraveliHome({ content }: { content: ContentDocument[] }) {
  const published = [...content.filter(item => item.kind === 'news'), ...content.filter(item => item.kind === 'tours')].slice(0, 2);
  const existing = published.map(item => ({ title: item.title, body: item.body, href: contentPublicPath(item.kind, item.slug)!, label: item.kind === 'news' ? 'خبر سفر' : 'پیشنهاد سفر', image: item.kind === 'tours' ? 'editorial-desert' : 'editorial-lake', action: item.kind === 'news' ? 'خواندن خبر' : 'مشاهده پیشنهاد' }));
  const fallbacks = [
    { title: 'جهان را از دریچهٔ روایت‌ها ببینید', body: 'داستان‌ها و نگاه‌های متفاوت، نقطهٔ شروعی برای کشف مسیر بعدی‌اند.', href: '/fa/journeys', label: 'روایت سفر', image: 'editorial-lake', action: 'کشف روایت‌ها' },
    { title: 'برای مسیر بعدی الهام بگیرید', body: 'پیشنهادهای منتشرشدهٔ سفر را ببینید و با فرصت‌های تازه آشنا شوید.', href: '/fa/tours', label: 'پیشنهاد سفر', image: 'editorial-desert', action: 'مشاهده پیشنهادها' },
  ];
  const stories=[...existing,...fallbacks.filter(f=>!existing.some(s=>s.href===f.href))].slice(0,2);
  stories.push({title:'مقاصد سفر و نقشه',body:'ایران و جهان را کشف کنید؛ از جاذبه‌های تاریخی و طبیعت تا اقامتگاه، سوغات و روایت‌های هر شهر.',href:'/fa/destinations',label:'کشف مقصد',image:'editorial-lake',action:'انتخاب مقصد و نقشه'});
  return <main id="main" className="traveli-home">
    <section className="home-hero" aria-labelledby="home-title">
      <Image className="home-hero-photo" src="/images/home/hero.webp" alt="چشم‌انداز مفهومی کوهستان و دریاچه در غروب؛ مسافری بر صخره" fill sizes="100vw" preload />
      <div className="home-hero-shade" aria-hidden="true" />
      <div className="home-container home-hero-inner"><div className="home-hero-copy"><h1 id="home-title">هر سفر، آغاز یک روایت</h1><p className="home-hero-description">جهان را از دریچهٔ سفرها، تجربه‌ها و داستان‌های تازه کشف کنید.</p><div className="home-hero-actions"><a href="#discover-traveli" className="home-hero-primary">شروع کشف</a><Link href="/fa/gallery" className="home-hero-secondary"><span>مشاهده گالری</span><ArrowLeftIcon size={21} weight="bold" aria-hidden="true" /></Link></div></div></div>
      <span className="home-concept-caption">تصویر مفهومی؛ ساخته‌شده با هوش مصنوعی</span>
    </section>
    <section id="discover-traveli" className="home-container home-editorial" aria-label="کشف TRAVELI">
      {stories.map(story => <article key={story.href} className="home-story"><div className="home-story-photo"><Image src={`/images/home/${story.image}.webp`} alt="تصویر مفهومی برای الهام سفر؛ عکس این مطلب نیست" fill sizes="(max-width: 700px) 100vw, 24vw" /><span className="home-photo-caption">تصویر مفهومی</span></div><div className="home-story-copy"><p className="home-eyebrow">{story.label}</p><h2><Link href={story.href}>{story.title}</Link></h2><p>{story.body.length > 180 ? `${story.body.slice(0, 180)}…` : story.body}</p><Link href={story.href} className="home-text-link">{story.action}<ArrowLeftIcon size={17} aria-hidden="true" /></Link></div></article>)}
    </section>
    <div className="home-store-sections">{shops.map(({ title, href, image, accent, Icon, copy }) => accent==='tours'?<HomeTours key={href} content={content}/>:<section key={href} className={`home-store-section home-store-${accent}`} aria-labelledby={`home-store-${accent}`}><div className="home-container home-store-inner"><Link href={href} className="home-store-photo" aria-label={`کشف ${title}`}><Image src={`/images/home/${image}.webp`} alt={`تصویر مفهومی دستهٔ ${title}؛ نمایش کالای واقعی نیست`} fill sizes="(max-width: 700px) 100vw, 55vw" /><span className="home-photo-caption">تصویر مفهومی</span></Link><div className="home-store-copy"><span className="home-store-symbol"><Icon size={32} aria-hidden="true" /></span><p className="home-eyebrow">جهانی مستقل در تراولی</p><h2 id={`home-store-${accent}`}>{title}</h2><p className="home-store-description">{copy}</p><Link href={href} className="home-store-action">کشف {title}<ArrowLeftIcon size={20} aria-hidden="true" /></Link></div></div></section>)}</div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'TRAVELI', url: `${process.env.APP_URL ?? 'http://localhost:3000'}/fa`, inLanguage: 'fa' }).replace(/</g, '\\u003c') }} />
  </main>;
}
