import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  return pageMetadata('/fa', 'سفر، تجربه و روایت');
}
export default async function Landing({ params }: { params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  return <main id="main" className="mx-auto max-w-6xl px-6 py-16">
    <section className="rounded-3xl bg-emerald-950 px-8 py-20 text-amber-50"><p className="text-sm tracking-widest">TRAVELI — روایت‌های سفر</p><h1 className="mt-8 max-w-2xl text-4xl leading-relaxed font-bold sm:text-6xl">هر سفر، آغاز یک روایت</h1><p className="mt-8 max-w-xl text-lg leading-9 text-emerald-100">جهان را از دریچه تجربه‌ها، تصویرها و داستان‌های تازه کشف کنید.</p><Link href="/fa/register" className="mt-10 inline-block rounded-xl bg-amber-200 px-7 py-4 font-bold text-emerald-950">آغاز همراهی</Link></section>
    <section className="mt-14 grid gap-6 sm:grid-cols-3" aria-label="کشف TRAVELI">{[['گالری سفر','/fa/gallery','روایت تصویری مقصدها'],['اخبار سفر','/fa/news','تازه‌های دنیای سفر'],['پیشنهادهای سفر','/fa/tours','فرصت‌های تازه برای کشف جهان']].map(([title, href, body]) => <article key={href} className="rounded-2xl border border-emerald-900/15 bg-white p-8"><h2 className="text-2xl font-bold"><Link href={href}>{title}</Link></h2><p className="mt-4 leading-8">{body}</p></article>)}</section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'TRAVELI', url: `${process.env.APP_URL ?? 'http://localhost:3000'}/fa`, inLanguage: 'fa' }).replace(/</g, '\\u003c') }} />
  </main>;
}
