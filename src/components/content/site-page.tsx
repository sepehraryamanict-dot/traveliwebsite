import Link from 'next/link';
import { pageDefinitions, type PageSlug } from '../../modules/content/domain/pages';
import { readSitePage } from '../../modules/content/infrastructure/site-pages';
import { pageMetadata } from '../../modules/seo/metadata';
export async function sitePageMetadata(slug: PageSlug) {
  const { page } = await readSitePage(slug);
  return { ...pageMetadata(pageDefinitions[slug].path, page?.title ?? pageDefinitions[slug].title, { filtered: !page }), ...(page ? { description: [...page.body.replace(/\s+/g, ' ').trim()].slice(0,160).join('') } : {}) };
}
export async function SitePage({ slug }: { slug: PageSlug }) {
  const { page, unavailable } = await readSitePage(slug);
  return <main className="mx-auto max-w-5xl px-6 py-12"><header className="surface-card p-7 sm:p-10"><span className="inline-block rounded-full bg-secondary/20 px-4 py-2 text-sm font-bold">{slug === 'contact' ? 'راه‌های ارتباط' : 'پشت روایت‌ها'}</span><h1 className="mt-5 break-words text-3xl font-bold sm:text-4xl">{page?.title ?? pageDefinitions[slug].title}</h1><div aria-hidden="true" className="mt-6 h-2 w-16 rounded-full bg-primary" /></header>
    <section className="surface-card mt-7 p-7 sm:p-10" aria-label="محتوای صفحه">{unavailable ? <p role="alert" className="leading-8">این صفحه موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.</p> : page ? <div className="whitespace-pre-line break-words leading-9">{page.body}</div> : <div><h2 className="text-xl font-bold">اطلاعات این صفحه به‌زودی منتشر می‌شود.</h2><p className="mt-4 leading-8 text-muted">تا آن زمان، روایت‌ها و مجموعه‌های دیگر تراولی را کشف کنید.</p></div>}<Link href="/fa" className="button-primary mt-8">بازگشت به تراولی</Link></section></main>;
}
