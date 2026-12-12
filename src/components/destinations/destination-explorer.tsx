'use client';

import {useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {MapTrifoldIcon} from '@phosphor-icons/react/dist/ssr/MapTrifold';
import {MountainsIcon} from '@phosphor-icons/react/dist/ssr/Mountains';
import {BankIcon} from '@phosphor-icons/react/dist/ssr/Bank';
import {CameraIcon} from '@phosphor-icons/react/dist/ssr/Camera';
import {SunIcon} from '@phosphor-icons/react/dist/ssr/Sun';
import {CompassIcon} from '@phosphor-icons/react/dist/ssr/Compass';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {DestinationMap} from './destination-map';
import {DestinationCard} from './destination-card';
import type {DestinationDiscovery} from '../../modules/destinations/infrastructure/published';
import type {DestinationQuery} from '../../modules/destinations/domain/discovery';
import type {PublicMapConfig} from '../../modules/destinations/map-config';

const themes = [
  {label: 'طبیعت بکر', key: 'category', value: 'pristine', Icon: MountainsIcon},
  {label: 'تاریخ و فرهنگ', key: 'category', value: 'historical', Icon: BankIcon},
  {label: 'عکاسی', key: 'category', value: 'photography', Icon: CameraIcon},
  {label: 'مناسب این فصل', key: 'season', value: 'now', Icon: SunIcon},
  {label: 'سفر کوتاه', key: 'category', value: 'short-trip', Icon: CompassIcon},
] as const;

const descriptions: Record<string, string> = {
  popular: 'چند نقطهٔ شروع برای کشف مسیر بعدی',
  pristine: 'چشم‌اندازهای باز و تجربه‌ای نزدیک‌تر به طبیعت',
  historical: 'رد پای زندگی، معماری و داستان‌های ماندگار',
  natural: 'از شکل زمین تا رنگ و سکوت چشم‌اندازها',
  photography: 'مقصدهایی برای دیدن، مکث‌کردن و ثبت یک قاب',
  season: 'با توجه به ماه‌های مناسبِ ثبت‌شده برای هر مقصد',
  'short-trip': 'فرصتی کوتاه برای تجربه‌ای تازه',
  'editor-pick': 'نگاهی منتخب به مقصدهای منتشرشده',
};

export function DestinationExplorer({discovery, query, mapConfig, overview = false}: {
  discovery: DestinationDiscovery; query: DestinationQuery; mapConfig: PublicMapConfig; overview?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const selectedMarker = discovery.markers.find(marker => marker.id === selected);
  const href = (changes: Record<string, string>) => {
    const params = new URLSearchParams();
    for (const key of ['q', 'country', 'region', 'city', 'category', 'season', 'view'] as const) {
      if (query[key]) params.set(key, String(query[key]));
    }
    if (query.bounds) {
      params.set('area', '1');
      for (const [key, value] of Object.entries(query.bounds)) params.set(key, String(value));
    }
    for (const [key, value] of Object.entries(changes)) params.set(key, value);
    return '/fa/destinations?' + params;
  };
  const activeFilters = [
    {key: 'q', label: query.q},
    {key: 'country', label: query.country ? 'کشور انتخاب‌شده' : undefined},
    {key: 'region', label: query.region ? 'منطقه انتخاب‌شده' : undefined},
    {key: 'city', label: query.city ? 'شهر انتخاب‌شده' : undefined},
    {key: 'category', label: query.category ? (themes.find(theme => theme.key === 'category' && theme.value === query.category)?.label ?? 'موضوع انتخاب‌شده') : undefined},
    {key: 'season', label: query.season ? 'زمان انتخاب‌شده' : undefined},
    {key: 'area', label: query.bounds ? 'محدوده نقشه' : undefined},
  ].filter(filter => filter.label);
  const removeFilter = (key: string) => {
    const changes: Record<string, string> = {[key]: ''};
    if (key === 'country') Object.assign(changes, {region: '', city: ''});
    if (key === 'region') changes.city = '';
    if (key === 'area') Object.assign(changes, {west: '', east: '', south: '', north: ''});
    return href(changes);
  };
  const showSection = (key: string) => {
    const section = discovery.sections.find(item => item.key === key);
    if (!section?.items.length) return null;
    return <section className={'destination-section destination-section--' + key} id={'discover-' + key}>
      <div className="destination-section-heading">
        <div><h2>{section.title}</h2><p>{descriptions[key]}</p></div>
        <Link href={key === 'popular' && section.href === '/fa/destinations' ? '/fa/destinations?view=list' : section.href}>دیدن همه<ArrowLeftIcon size={18} aria-hidden="true" /></Link>
      </div>
      <div className="destination-grid">{section.items.slice(0, ['season', 'short-trip', 'editor-pick'].includes(key) ? 1 : 3).map(item => <DestinationCard key={item.id} item={item} />)}</div>
    </section>;
  };

  return <>
    <nav aria-label="حال‌وهوای سفر" className="destination-themes">
      {themes.map(({label, key, value, Icon}) => <Link key={value} href={href({[key]: value})} aria-current={query[key] === value ? 'page' : undefined}>
        <Icon size={22} aria-hidden="true" />{label}
      </Link>)}
    </nav>
    {activeFilters.length > 0 && <div className="destination-active-filters">
      {activeFilters.map(filter => <Link key={filter.key} href={removeFilter(filter.key)} aria-label={'حذف فیلتر ' + filter.label}>{filter.label}<span aria-hidden="true">×</span></Link>)}
      <Link href="/fa/destinations">پاک‌کردن همه</Link>
    </div>}
    {overview ? <>
      {showSection('popular')}
      <section id="destination-route-map" data-promo-slot={1} className="destination-route-banner" aria-labelledby="destination-route-title">
        <Image
          src="/images/destinations/banner-route-map-v3.webp"
          alt="تصویرسازی الی در حال بررسی نقشه روی میز، کنار کمپر در دشت"
          width={2172}
          height={724}
          sizes="(max-width: 800px) 200vw, (max-width: 1440px) 100vw, 1320px"
          className="destination-route-banner-image"
        />
        <div className="destination-route-banner-copy">
          <h2 id="destination-route-title">هر مقصد، شروع یک مسیر تازه</h2>
          <p>مسیر بعدی‌ات را روی نقشه پیدا کن.</p>
          <Link href="/fa/destinations?view=map" className="destination-hero-primary">کشف روی نقشه<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
          <small>تصویرسازی با هوش مصنوعی</small>
        </div>
      </section>
      <section className="destination-map-entry">
        <MapTrifoldIcon size={64} weight="light" aria-hidden="true" />
        <div><h2>مقصدت را روی نقشه پیدا کن</h2><p>موقعیت مقصدها را ببین و از روی نقشه وارد راهنمای هرکدام شو.</p></div>
        <Link href="/fa/destinations?view=map" className="destination-hero-primary">کشف روی نقشه<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
      </section>
      <section id="destination-pristine-nature" data-promo-slot={2} className="destination-route-banner" aria-labelledby="destination-pristine-title">
        <Image
          src="/images/destinations/banner-pristine-nature-eli-v5.webp"
          alt="تصویرسازی الی با پوشش طبیعت‌گردی در مسیر چمنزاری مه‌آلود، با کمپر در حاشیه و نور صبحگاهی"
          width={1774}
          height={887}
          sizes="(max-width: 800px) 150vw, (max-width: 1440px) 100vw, 1320px"
          className="destination-route-banner-image"
        />
        <div className="destination-route-banner-copy">
          <h2 id="destination-pristine-title">کمی دورتر، کمی نزدیک‌تر به طبیعت</h2>
          <p>مسیرهای تازه و مقصدهای بکر طبیعت‌گردی را کشف کن.</p>
          <Link href="/fa/destinations?category=pristine" className="destination-hero-primary">کشف طبیعت بکر<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
          <small>تصویرسازی با هوش مصنوعی</small>
        </div>
      </section>
      {showSection('pristine')}
      <section id="destination-alley-stories" data-promo-slot={3} className="destination-route-banner" aria-labelledby="destination-alley-title">
        <Image
          src="/images/destinations/banner-alley-stories-v4.webp"
          alt="تصویرسازی الی با پیراهن فیروزه‌ای و طلادوزی، در حال قدم‌زدن در کوچه‌ای با طاق آجری"
          width={2172}
          height={724}
          sizes="(max-width: 800px) 200vw, (max-width: 1440px) 100vw, 1320px"
          className="destination-route-banner-image"
        />
        <div className="destination-route-banner-copy">
          <h2 id="destination-alley-title">پشت هر کوچه، یک روایت</h2>
          <p>از کوچه‌ها تا بناها، تاریخ را کشف کن.</p>
          <Link href="/fa/destinations?category=historical" className="destination-hero-primary">دیدن جاذبه‌های تاریخی<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
          <small>تصویرسازی با هوش مصنوعی</small>
        </div>
      </section>
      {showSection('historical')}
      {showSection('natural')}
      <section id="destination-photography-story" data-promo-slot={4} className="destination-route-banner destination-photography-banner" aria-labelledby="destination-photography-title">
        <Image
          src="/images/destinations/banner-photography-eli-v5.webp"
          alt="تصویرسازی الی از نمای بالا و پشت سر، در حال عکاسی از آبشار جنگلی؛ منظره روی نمایشگر دوربین واضح است"
          width={1774}
          height={887}
          sizes="(max-width: 1440px) 100vw, 1320px"
          className="destination-route-banner-image"
        />
        <div className="destination-route-banner-copy">
          <h2 id="destination-photography-title">بعضی مقصدها، یک قاب تازه‌اند</h2>
          <p>لوکیشن‌های عکاسی را کشف کن و قاب بعدی‌ات را بساز.</p>
          <Link href="/fa/destinations?category=photography" className="destination-hero-primary">کشف لوکیشن‌های عکاسی<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
          <small>تصویرسازی با هوش مصنوعی</small>
        </div>
      </section>
      {showSection('photography')}
      <section id="destination-short-trip" data-promo-slot={5} className="destination-route-banner" aria-labelledby="destination-short-trip-title">
        <Image
          src="/images/destinations/banner-short-trip-eli-v1.webp"
          alt="تصویرسازی الی در حال بستن کیف کوچک سفر کنار نقشه و فنجان روی میز کمپر"
          width={2172}
          height={724}
          sizes="(max-width: 800px) 200vw, (max-width: 1440px) 100vw, 1320px"
          className="destination-route-banner-image"
        />
        <div className="destination-route-banner-copy">
          <h2 id="destination-short-trip-title">وقت کم، تجربه تازه</h2>
          <p>برای تجربه‌ای تازه، از یک سفر کوتاه شروع کن.</p>
          <Link href="/fa/destinations?category=short-trip" className="destination-hero-primary">مقصدهای سفر کوتاه<ArrowLeftIcon size={20} aria-hidden="true" /></Link>
          <small>تصویرسازی با هوش مصنوعی</small>
        </div>
      </section>
      <div className="destination-editorial-panels">{showSection('season')}{showSection('short-trip')}{showSection('editor-pick')}</div>
      <section id="destination-experience-story" data-promo-slot={6} className="destination-route-banner destination-planning-banner" aria-labelledby="destination-experience-title">
        <Image
          src="/images/destinations/banner-destination-experience-eli-v6.webp"
          alt="نمای هوایی تصویرسازی الی در حال علامت‌زدن نقشه کنار کمپر و پنل خورشیدی، با چشم‌انداز دشت و جاده در پایین پرتگاه"
          width={1774}
          height={887}
          sizes="(max-width: 1440px) 100vw, 1320px"
          className="destination-route-banner-image"
        />
        <div className="destination-route-banner-copy">
          <h2 id="destination-experience-title">مقصدت را بشناس؛ تجربه‌ات را انتخاب کن</h2>
          <p>راهنمای مقصد را ببین و تجربه‌های مرتبط با سفرت را پیدا کن.</p>
          <a href="#destination-search" className="destination-hero-primary">پیدا کردن مقصد<ArrowLeftIcon size={20} aria-hidden="true" /></a>
          <small>تصویرسازی با هوش مصنوعی</small>
        </div>
      </section>
      <section className="destination-services-note">
        <CompassIcon size={36} aria-hidden="true" />
        <div><h2>از یک مقصد، به تجربه‌های سفر برس</h2><p>وارد راهنمای هر مقصد شو و اقامتگاه‌ها، تورها، سوغات و روایت‌های منتشرشدهٔ مرتبط را بررسی کن.</p></div>
        <a href="#destination-search">پیدا کردن مقصد<ArrowLeftIcon size={18} aria-hidden="true" /></a>
      </section>
      {!discovery.total && <p className="destination-empty">هنوز مقصدی منتشر نشده است. پس از انتشار، مجموعه‌های سفر در این صفحه نمایش داده می‌شوند.</p>}
    </> : <section className="destination-results-section" aria-labelledby="destination-results-title">
      <div className="destination-toolbar">
        <h2 id="destination-results-title">{discovery.total.toLocaleString('fa-IR')} مقصد</h2>
        <nav aria-label="نمایش نتایج" className="destination-view-toggle">
          <Link href={href({view: 'list', page: String(query.page)})} aria-current={query.view === 'list' ? 'page' : undefined}>فهرست</Link>
          <Link href={href({view: 'map', page: String(query.page)})} aria-current={query.view === 'map' ? 'page' : undefined}>نقشه</Link>
        </nav>
      </div>
      <div className={'destination-results-layout' + (query.view === 'map' ? ' destination-results-layout--map' : '')}>
        {query.view === 'map' && <div className="destination-results-map">
          <DestinationMap markers={discovery.markers} selectedId={selected} onSelect={setSelected} config={mapConfig} />
          {selectedMarker && <aside role="status" className="destination-map-selection"><Link href={selectedMarker.href}>{selectedMarker.title} — دیدن راهنمای مقصد</Link>{selectedMarker.approximate && <small>موقعیت تقریبی</small>}</aside>}
          {discovery.truncated && <p role="status">نقشه حداکثر ۲۰۰ مقصد را نمایش می‌دهد؛ جست‌وجو را محدود کنید.</p>}
        </div>}
        <div className="destination-results-list">
          {selectedMarker && !discovery.items.some(item => item.id === selected) && <p className="destination-empty">مقصد انتخاب‌شده در صفحهٔ دیگری از فهرست است. از خلاصهٔ نقشه وارد راهنمای آن شوید.</p>}
          <div className="destination-grid" id="destination-results">{discovery.items.map(item => <DestinationCard key={item.id} item={item} selected={selected === item.id} onSelect={query.view === 'map' ? () => setSelected(item.id) : undefined} />)}</div>
          {!discovery.items.length && <div className="destination-empty"><p>برای این انتخاب هنوز مقصد منتشرشده‌ای ثبت نشده است.</p><Link href="/fa/destinations">بازگشت به کشف مقاصد</Link></div>}
          <nav aria-label="صفحه‌بندی مقاصد" className="destination-toolbar">
            {query.page > 1 && <Link href={href({page: String(query.page - 1)})}>صفحه قبل</Link>}
            {query.page * 12 < discovery.total && <Link href={href({page: String(query.page + 1)})}>صفحه بعد</Link>}
          </nav>
        </div>
      </div>
      <Link className="destination-back-link" href="/fa/destinations">بازگشت به کشف مقاصد</Link>
    </section>}
  </>;
}
