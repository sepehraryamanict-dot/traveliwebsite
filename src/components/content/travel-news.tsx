import Image from 'next/image';
import Link from 'next/link';
import { isActiveNotice, newsPath, type TravelNews } from '../../modules/content/domain/travel-news';
import styles from './travel-news.module.css';
import { ShareTravelNews } from './share-travel-news';

const dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'long', timeZone: 'Asia/Tehran' });
const stampFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Tehran' });
const expiryDate = (value: string) => new Date(value + 'T12:00:00+03:30');
const noticeStatus = (value: string) => isActiveNotice(value, new Date()) ? 'معتبر تا ' + dateFormat.format(expiryDate(value)) : 'پایان‌یافته';
const href = (item: TravelNews) => newsPath + '/' + item.slug;

export function NewsMasthead() {
  return <header className={styles.masthead}>
    <Image className={styles.heroImage} src="/images/news/eli-railway-hero.webp"
      alt="الی با چمدان روی سکوی ایستگاه روستایی و روزنامهٔ اخبار سفر ایران در پیش‌زمینه"
      width={1672} height={941} sizes="100vw" preload unoptimized />
    <div className={styles.mastCopy}>
      <nav aria-label="مجله تراولی"><Link href="/fa/journeys">روایت‌ها</Link><Link href="/fa/experiences">تجربه‌ها</Link><span aria-current="page">اخبار سفر</span></nav>
      <p className={styles.kicker}>مجله تراولی</p>
      <h1>اخبار سفر</h1>
      <p className={styles.deck}>تازه‌های مقصدها، مسیرها و رویدادهایی که روی برنامه سفرتان اثر می‌گذارند.</p>
    </div>
  </header>;
}

export function NewsBenchBanner() {
  return <figure className={styles.benchBanner}>
    <Image src="/images/news/eli-railway-bench.webp" width={2172} height={724}
      alt="نمای پشت شانهٔ الی کنار دیوار ایستگاه، با روزنامهٔ باز دربارهٔ خانه‌های تاریخی کاشان، بازار تبریز و کویر لوت و امتداد ریل در سمت راست"
      sizes="(max-width: 760px) 100vw, 76rem" unoptimized />
  </figure>;
}

function NewsImage({ item, eager = false }: { item: TravelNews; eager?: boolean }) {
  // CMS images can use editorial sources on any HTTP(S) host.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={item.image} alt={item.alt} loading={eager ? 'eager' : 'lazy'} referrerPolicy="no-referrer" style={{ objectPosition: item.focusX + '% ' + item.focusY + '%' }} />;
}

export function NewsCard({ item, variant }: { item: TravelNews; variant: 'lead' | 'selected' | 'latest' }) {
  return <article className={styles.card} data-variant={variant} data-has-image={Boolean(item.image)}>
    {item.image && <div className={styles.photo}><NewsImage item={item} eager={variant === 'lead'} /></div>}
    <div className={styles.cardCopy}>
      <p className={styles.metadata}>{item.category && <span className={styles.tag}>{item.category}</span>}{item.destination && <span>{item.destination}</span>}{item.expires && <span className={styles.noticeTag}>{noticeStatus(item.expires)}</span>}{item.publishedAt && <time dateTime={item.publishedAt.toISOString()}>{dateFormat.format(item.publishedAt)}</time>}</p>
      <h3><Link href={href(item)}>{item.title}</Link></h3>
      {(item.summary || variant !== 'selected') && <p className={styles.summary}>{item.summary || item.body}</p>}
    </div>
  </article>;
}

export function NewsNotice({ item }: { item: TravelNews }) {
  return <aside className={styles.notice} aria-label="اطلاعیه مؤثر بر سفر">
    <div><strong>{item.destination ? 'اطلاعیه سفر · ' + item.destination : 'اطلاعیه سفر'}</strong><p>{item.impact}</p><time dateTime={item.expires}>معتبر تا {dateFormat.format(expiryDate(item.expires))}</time></div>
    <Link href={href(item)}>جزئیات اطلاعیه <span aria-hidden="true">←</span></Link>
  </aside>;
}

export function TravelNewsArticle({ item, related = [], preview = false }: { item: TravelNews; related?: TravelNews[]; preview?: boolean }) {
  const initial = item.firstPublishedAt ?? item.publishedAt;
  const changed = initial && item.publishedAt && item.publishedAt > initial;
  return <main dir="rtl" className={styles.page}>
    <article className={styles.article}>
      {preview && <p role="status" className={styles.tag}>پیش‌نمایش منتشرنشده</p>}
      <Link className={styles.back} href={newsPath}>بازگشت به اخبار سفر</Link>
      <p className={styles.metadata}>{item.category && <span className={styles.tag}>{item.category}</span>}{item.destination && <span>{item.destination}</span>}</p>
      <h1>{item.title}</h1>
      {item.summary && <p className={styles.deck}>{item.summary}</p>}
      <div className={styles.metadata}>
        {initial && <time dateTime={initial.toISOString()}>انتشار {stampFormat.format(initial)}</time>}
        {changed && item.publishedAt && <time dateTime={item.publishedAt.toISOString()}>به‌روزرسانی {stampFormat.format(item.publishedAt)}</time>}
        {item.expires && <span className={styles.tag}>{noticeStatus(item.expires)}</span>}
      </div>
      {item.image && <figure className={styles.articlePhoto}><NewsImage item={item} eager />{item.credit && <figcaption>{item.credit}</figcaption>}</figure>}
      {item.impact && <aside className={styles.impact}><h2>برای سفر شما چه تغییری می‌کند؟</h2><p>{item.impact}</p></aside>}
      <p className={styles.body}>{item.body}</p>
      {item.source && <p className={styles.source}>منبع خبر · {item.sourceUrl ? <a href={item.sourceUrl} rel="noreferrer">{item.source}</a> : item.source}</p>}
      {!preview && <ShareTravelNews title={item.title} />}
      {(item.relatedPath || related.length > 0) && <section className={styles.related}><h2>از همین مقصد و موضوع</h2><ul>{item.relatedPath && <li><Link href={item.relatedPath}>{item.relatedTitle}</Link></li>}{related.slice(0, item.relatedPath ? 2 : 3).map(news => <li key={news.id}><Link href={href(news)}>{news.title}</Link></li>)}</ul></section>}
    </article>
  </main>;
}

