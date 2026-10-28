import Link from 'next/link';
import { parseSearchQuery, searchPublic, searchHref, searchRawQueryLimit, type SearchResult } from '../../../modules/search/search';
import { publicSearchProvider } from '../../../modules/search/local-provider';
import { pageMetadata } from '../../../modules/seo/metadata';
import { logEvent, correlationId } from '../../../lib/observability/logging';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('/fa/search', 'جست‌وجو در تراولی');
const labels = { destinations:'مقاصد سفر', all: 'همه بخش‌ها', news: 'اخبار سفر', tours: 'پیشنهاد سفر', pages: 'صفحات سایت', journeys: 'روایت‌ها', experiences: 'تجربه‌ها', jeweli: 'جوولی', souvenirs: 'سوغات', 'travel-shop': 'تجهیزات سفر', gallery: 'گالری عمومی' };
const number = new Intl.NumberFormat('fa-IR');
export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseSearchQuery(await searchParams);
  let result: SearchResult | null = null;
  let unavailable = false;
  try { result = await searchPublic(publicSearchProvider, query); }
  catch { unavailable = true; logEvent('error', 'search.unavailable', { requestId: correlationId(null) }); }
  return <main className="mx-auto max-w-6xl px-6 py-12">
    <header className="surface-card bg-primary-soft p-6 sm:p-9"><p className="text-sm font-bold text-muted">پیدا کنید، کشف کنید</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">جست‌وجو در تراولی</h1><p className="mt-4 max-w-2xl leading-8 text-muted">در روایت‌ها، تجربه‌ها، خبرها، پیشنهادهای سفر، محصولات و گالری عمومی جست‌وجو کنید.</p>
      <form action="/fa/search" method="get" className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
        <label className="font-bold">عبارت جست‌وجو<input name="q" type="search" required minLength={2} maxLength={searchRawQueryLimit} defaultValue={query.q} placeholder="مثلاً حلقه، سفر یا کمپ" className="field-input mt-2" /></label>
        <label className="font-bold">نوع نتیجه<select name="type" defaultValue={query.type} className="field-input mt-2">{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="font-bold">مرتب‌سازی نتایج<select name="sort" defaultValue={query.sort} className="field-input mt-2"><option value="relevance">مرتبط‌ترین</option><option value="newest">تازه‌ترین انتشار</option></select></label>
        <button className="button-primary self-end">جست‌وجو</button>
      </form>
    </header>
    <section aria-label="نتایج جست‌وجو" className="mt-8">
      {query.status === 'empty' && <div className="surface-card p-8"><h2 className="text-xl font-bold">برای شروع، یک عبارت جست‌وجو کنید</h2><p className="mt-3 leading-8 text-muted">حداقل دو حرف بنویسید و در صورت نیاز، بخش موردنظر را انتخاب کنید.</p></div>}
      {query.status === 'invalid' && <p role="alert" className="surface-card p-6">عبارت یا فیلتر جست‌وجو معتبر نیست. عبارت باید بین ۲ تا ۱۰۰ حرف باشد؛ فیلترها را دوباره انتخاب کنید.</p>}
      {unavailable && <p role="alert" className="surface-card p-6">جست‌وجو موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.</p>}
      {query.status === 'valid' && !unavailable && result && <>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold">{number.format(result.total)} نتیجه</h2><Link href="/fa/search" className="font-bold underline">پاک کردن جست‌وجو</Link></div>
        {result.items.length > 0 ? <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{result.items.map(item => <li key={`${item.kind}:${item.id}`} className="surface-card flex flex-col p-6"><span className="w-fit rounded-full bg-secondary/20 px-3 py-2 text-xs font-bold">{labels[item.kind]}</span><h3 className="mt-4 break-words text-xl font-bold"><Link href={item.href} className="underline underline-offset-4">{item.title}</Link></h3><p className="mt-4 break-words leading-8 text-muted">{item.excerpt}</p></li>)}</ul> : <div className="surface-card p-8"><p>{result.total ? 'در این صفحه نتیجه‌ای نیست.' : 'نتیجه‌ای برای این جست‌وجو پیدا نشد.'}</p><p className="mt-3 leading-8 text-muted">عبارت کوتاه‌تر یا بخش دیگری را امتحان کنید.</p>{result.total > 0 && <Link href={searchHref(query, 1)} className="mt-4 inline-block font-bold underline">بازگشت به صفحهٔ اول</Link>}</div>}
        {result.pageCount > 1 && query.page <= result.pageCount && <nav aria-label="صفحه‌بندی نتایج" className="mt-8 flex flex-wrap items-center justify-center gap-5">{query.page > 1 && <Link href={searchHref(query, query.page - 1)} className="button-primary">صفحهٔ قبل</Link>}<p>صفحهٔ {number.format(query.page)} از {number.format(result.pageCount)}</p>{query.page < result.pageCount && <Link href={searchHref(query, query.page + 1)} className="button-primary">صفحهٔ بعد</Link>}</nav>}
      </>}
    </section>
  </main>;
}
