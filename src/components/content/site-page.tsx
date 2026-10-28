import Link from 'next/link';
import { pageDefinitions, type PageSlug } from '../../modules/content/domain/pages';
import { readSitePage } from '../../modules/content/infrastructure/site-pages';
import { pageMetadata } from '../../modules/seo/metadata';
import {parseContactPage,contactLinkFields} from '../../modules/content/domain/contact-links';
export async function sitePageMetadata(slug: PageSlug) {
  const { page } = await readSitePage(slug);
  const copy=slug==='contact'?parseContactPage(page?.body??'').body:page?.body;
  return { ...pageMetadata(pageDefinitions[slug].path, page?.title ?? pageDefinitions[slug].title, { filtered: !page }), ...(copy ? { description: [...copy.replace(/\s+/g, ' ').trim()].slice(0,160).join('') } : {}) };
}
export async function SitePage({ slug }: { slug: PageSlug }) {
  const { page, unavailable } = await readSitePage(slug);
  const contact=slug==='contact'?parseContactPage(page?.body??''):null;
  return <main className="mx-auto max-w-5xl px-6 py-12"><header className="surface-card p-7 sm:p-10"><span className="inline-block rounded-full bg-secondary/20 px-4 py-2 text-sm font-bold">{slug === 'contact' ? 'راه‌های ارتباط' : 'پشت روایت‌ها'}</span><h1 className="mt-5 break-words text-3xl font-bold sm:text-4xl">{page?.title ?? pageDefinitions[slug].title}</h1><div aria-hidden="true" className="mt-6 h-2 w-16 rounded-full bg-primary" /></header>
    <section className="surface-card mt-7 p-7 sm:p-10" aria-label="محتوای صفحه">{unavailable ? <p role="alert" className="leading-8">این صفحه موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.</p> : page ? <div className="whitespace-pre-line break-words leading-9">{contact?.body??page.body}</div> : <div><h2 className="text-xl font-bold">اطلاعات این صفحه به‌زودی منتشر می‌شود.</h2><p className="mt-4 leading-8 text-muted">تا آن زمان، روایت‌ها و مجموعه‌های دیگر تراولی را کشف کنید.</p></div>}{contact&&<><ul className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="راه‌های رسمی ارتباط">{contactLinkFields.filter(([key])=>key!=='support').map(([key,label])=><li key={key}>{contact.links[key]?<a className="block rounded-xl border border-line p-5 font-bold" href={contact.links[key]!} {...(contact.links[key]!.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{label}{key==='phone'&&<span className="ms-3" dir="ltr">{contact.links.phone!.replace('tel:','')}</span>}</a>:<span className="block rounded-xl border border-line p-5 text-muted" aria-disabled="true">{label} · به‌زودی</span>}</li>)}</ul><section id="purchase-support" className="mt-8 scroll-mt-8 rounded-xl bg-primary-soft p-6"><h2 className="text-xl font-bold">پشتیبانی خرید</h2><p className="mt-3 leading-8">برای پیگیری خرید، شماره سفارش را هنگام تماس آماده داشته باشید.</p>{contact.links.phone&&<a className="mt-4 inline-block font-bold underline" href={contact.links.phone}>تماس با پشتیبانی خرید</a>}{contact.links.support&&contact.links.support!=='/fa/contact#purchase-support'&&<a className="ms-4 mt-4 inline-block font-bold underline" href={contact.links.support}>راه ارتباط با پشتیبانی</a>}</section></>}<Link href="/fa" className="button-primary mt-8">بازگشت به تراولی</Link></section></main>;
}
