import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '../../modules/seo/metadata';
import { publishedContent } from '../../modules/content/infrastructure/published';
import { ContentCard } from '../../components/content/content-card';
import { galleryItems } from '../../modules/gallery/service';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  return pageMetadata('/fa', 'سفر، تجربه و روایت');
}
export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  const content = await publishedContent();
  const previews = await galleryItems(null);
  return <main id="main" className="mx-auto max-w-6xl px-6 py-16">
    <section className="rounded-3xl bg-primary px-8 py-20 text-ink"><p className="text-sm tracking-widest">TRAVELI — روایت‌های سفر</p><h1 className="mt-8 max-w-2xl text-4xl leading-relaxed font-bold sm:text-6xl">هر سفر، آغاز یک روایت</h1><p className="mt-8 max-w-xl text-lg leading-9 text-ink/80">جهان را از دریچه تجربه‌ها، تصویرها و داستان‌های تازه کشف کنید.</p><Link href="/fa/register" className="mt-10 inline-block rounded-xl bg-accent px-7 py-4 font-bold text-ink">آغاز همراهی</Link></section>
    <section className="mt-14 grid gap-6 sm:grid-cols-3" aria-label="کشف TRAVELI">{[['سوغات','/fa/souvenirs','یادگاری‌های مقصد؛ روایت سازنده و فرهنگ محلی'],['گالری سفر','/fa/gallery','روایت تصویری مقصدها'],['اخبار سفر','/fa/news','تازه‌های دنیای سفر'],['پیشنهادهای سفر','/fa/tours','فرصت‌های تازه برای کشف جهان']].map(([title, href, body]) => <article key={href} className="rounded-2xl border border-line bg-white p-8"><h2 className="text-2xl font-bold"><Link href={href}>{title}</Link></h2><p className="mt-4 leading-8">{body}</p></article>)}</section>
    <section className="mt-14" aria-label="تازه‌های TRAVELI"><h2 className="mb-6 text-3xl font-bold">تازه‌های سفر</h2><div className="grid gap-6 sm:grid-cols-2">{content.slice(0, 4).map(item => <ContentCard key={item.id} content={item} />)}</div></section>
    <section className="mt-14" aria-label="پیش‌نمایش گالری"><h2 className="mb-6 text-3xl font-bold">روایت‌های تصویری</h2><div className="grid gap-6 sm:grid-cols-3">{previews.map(item => <article className="rounded-2xl border bg-white p-6" key={item.id}><h3 className="text-xl font-bold">{item.title}</h3><p className="mt-4">{item.publicPreview}</p><Link className="mt-4 block underline" href="/fa/gallery">مشاهده گالری</Link></article>)}</div></section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'TRAVELI', url: `${process.env.APP_URL ?? 'http://localhost:3000'}/fa`, inLanguage: 'fa' }).replace(/</g, '\\u003c') }} />
  </main>;
}
