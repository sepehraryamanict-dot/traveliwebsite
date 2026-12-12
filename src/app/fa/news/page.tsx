import Link from 'next/link';
import { NewsBenchBanner, NewsCard, NewsMasthead, NewsNotice } from '../../../components/content/travel-news';
import styles from '../../../components/content/travel-news.module.css';
import { publishedContent } from '../../../modules/content/infrastructure/published';
import { isActiveNotice, newsCategories, newsPath, normalizeNewsSearch, toTravelNews } from '../../../modules/content/domain/travel-news';
import { pageMetadata } from '../../../modules/seo/metadata';

export const dynamic = 'force-dynamic';
const views = [['latest', 'تازه‌ترین خبرها'], ['archive', 'آرشیو اخبار'], ['notices', 'اطلاعیه‌ها']] as const;
type Query = Record<string, string | string[] | undefined>;
const first = (value: Query[string]) => typeof value === 'string' ? value.trim().slice(0, 180) : '';
export async function generateMetadata({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  return pageMetadata(newsPath, 'اخبار سفر', { filtered: ['q', 'category', 'destination', 'page', 'view'].some(key => Boolean(query[key])) });
}

export default async function News({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, content] = await Promise.all([searchParams, publishedContent()]);
  const news = content.filter(item => item.kind === 'news').map(toTravelNews);
  const view = query.view === 'archive' || query.view === 'notices' ? query.view : 'latest';
  const scope = view === 'notices' ? news.filter(item => item.expires) : news;
  const destinations = [...new Set(scope.map(item => item.destination).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'fa'));
  const q = first(query.q);
  const category = first(query.category);
  const destination = first(query.destination);
  const filtered = Boolean(q || category || destination);
  const requested = Number(first(query.page));
  const lead = !filtered && view === 'latest' ? news.find(item => item.placement === 'lead') : undefined;
  const selected = lead ? news.filter(item => item.placement === 'selected').slice(0, 2) : [];
  const featured = new Set([lead?.id, ...selected.map(item => item.id)]);
  const list = scope.filter(item =>
    !featured.has(item.id) && (!category || item.category === category) &&
    (!destination || normalizeNewsSearch(item.destination) === normalizeNewsSearch(destination)) &&
    normalizeNewsSearch([item.title, item.summary, item.destination, item.category, item.impact, item.body].join(' ')).includes(normalizeNewsSearch(q))
  );
  const size = 9;
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, pages) : 1;
  const visible = list.slice((page - 1) * size, page * size);
  const now = new Date();
  const notices = view === 'latest' && page === 1 && !filtered ? news.filter(item => isActiveNotice(item.expires, now)) : [];
  const pageHref = (number: number, target: typeof view = view, reset = false) => {
    const params = new URLSearchParams(Object.entries({ view: target === 'latest' ? '' : target, q: reset ? '' : q, category: reset ? '' : category, destination: reset ? '' : destination, page: number > 1 ? String(number) : '' }).filter(([, value]) => value));
    return newsPath + (params.size ? '?' + params : '') + '#latest-news';
  };

  return <main className={styles.page} dir="rtl">
    <NewsMasthead />
    <div className={styles.shell}>
      <form key={[view, q, category, destination].join('|')} action={newsPath + '#latest-news'} className={styles.filters} role="search" aria-label="جست‌وجوی اخبار سفر">
        {view !== 'latest' && <input type="hidden" name="view" value={view} />}
        <label>جست‌وجو<input name="q" type="search" maxLength={180} defaultValue={q} placeholder="نام مقصد یا عبارت خبر" /></label>
        <label>موضوع<select name="category" defaultValue={category}><option value="">همه موضوع‌ها</option>{newsCategories.map(name => <option key={name}>{name}</option>)}</select></label>
        <label>مقصد<select name="destination" defaultValue={destination}><option value="">همه مقصدها</option>{destinations.map(name => <option key={name}>{name}</option>)}</select></label>
        <button type="submit">نمایش خبرها</button>
      </form>
      {view === 'latest' && page === 1 && !filtered && <NewsBenchBanner />}
      {notices.length > 0 && <section className={styles.noticeStack} aria-label="اطلاعیه‌های فعال سفر">
        {notices.slice(0, 2).map(item => <NewsNotice key={item.id} item={item} />)}
        {notices.length > 2 && <Link href={pageHref(1, 'notices')}>همه اطلاعیه‌ها</Link>}
      </section>}
      {lead && page === 1 && <section aria-labelledby="featured-news" className={styles.section}>
        <h2 id="featured-news" className={styles.sectionTitle}>خبرهای منتخب</h2>
        <div className={styles.featured} data-has-selected={selected.length > 0}>
          <NewsCard item={lead} variant="lead" />
          {selected.length > 0 && <div className={styles.side}>{selected.map(item => <NewsCard key={item.id} item={item} variant="selected" />)}</div>}
        </div>
      </section>}
      <section id="latest-news" aria-labelledby="latest-title" className={styles.section}>
        <nav className={styles.views} aria-label="بخش‌های اخبار سفر">
          {views.map(([name, label]) => <Link key={name} href={pageHref(1, name)} aria-current={name === view ? 'page' : undefined}>{label}</Link>)}
        </nav>
        <div className={styles.sectionHead}><h2 id="latest-title" className={styles.sectionTitle}>{filtered ? 'نتیجه جست‌وجو' : views.find(([name]) => name === view)?.[1]}</h2>{filtered && <Link href={pageHref(1, view, true)}>پاک کردن فیلترها</Link>}</div>
        {visible.length ? <div className={styles.grid}>{visible.map(item => <NewsCard key={item.id} item={item} variant="latest" />)}</div>
          : <p className={styles.empty}>{filtered ? 'خبری با این فیلترها پیدا نشد.' : view === 'notices' ? 'هنوز اطلاعیه‌ای منتشر نشده است.' : lead ? 'همه خبرهای این صفحه در بخش منتخب آمده‌اند.' : 'هنوز خبری در این بخش منتشر نشده است.'}</p>}
        {pages > 1 && <nav className={styles.pagination} aria-label="صفحه‌بندی خبرها">
          {page > 1 && <Link href={pageHref(page - 1)}>صفحه قبل</Link>}
          <span>صفحه {page.toLocaleString('fa-IR')} از {pages.toLocaleString('fa-IR')}</span>
          {page < pages && <Link href={pageHref(page + 1)}>صفحه بعد</Link>}
        </nav>}
      </section>
      <aside className={styles.account} aria-labelledby="travel-news-preferences">
        <div><h2 id="travel-news-preferences">اعلان‌های سفر</h2><p>ترجیح دریافت اطلاع‌رسانی سفر را در حساب خود ثبت کنید.</p></div>
        <Link href="/fa/account/privacy#travel-notifications">تنظیم اعلان‌های سفر <span aria-hidden="true">←</span></Link>
      </aside>
    </div>
  </main>;
}
