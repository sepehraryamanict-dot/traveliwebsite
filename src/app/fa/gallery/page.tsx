import { viewerId } from '../../../lib/auth/viewer';
import { galleryItems } from '../../../modules/gallery/service';
import { pageMetadata } from '../../../modules/seo/metadata';
import Link from 'next/link';
import {photoOfferReader} from '../../../modules/commerce/infrastructure/photo-runtime';
export const metadata = pageMetadata('/fa/gallery', 'گالری سفر');
export const dynamic = 'force-dynamic';
export default async function Gallery() {
  const items = await galleryItems(await viewerId());
  const offers = new Set((await photoOfferReader.publicList()).map(offer=>offer.galleryItemId));
  return <main className="mx-auto max-w-6xl px-6 py-14"><p className="mb-4 text-sm font-bold text-muted">از دریچه تصویر</p><h1 className="text-4xl font-bold">گالری سفر</h1><p className="mt-5 leading-8 text-muted">پیش‌نمایش روایت‌ها را ببینید؛ برای دسترسی بیشتر، طرح عضویت خود را انتخاب کنید.</p><div className="mt-10 grid gap-6 sm:grid-cols-3">{items.map(item => <article key={item.id} id={`gallery-${item.id}`} className="surface-card flex scroll-mt-8 flex-col p-7"><div aria-hidden="true" className={`mb-6 h-2 w-12 rounded-full ${item.locked ? 'bg-secondary' : 'bg-primary'}`} /><h2 className="text-2xl font-bold">{item.title}</h2><p className="my-5 leading-8 text-muted">{item.publicPreview}</p>{item.locked ? <div className="mt-auto rounded-2xl bg-surface p-5"><p className="font-bold">قفل شده</p><p className="mt-2 text-sm leading-7 text-muted">این روایت با عضویت دارای دسترسی باز می‌شود.</p><Link className="mt-4 inline-block font-bold underline underline-offset-4" href="/fa/plans">مشاهده طرح‌های عضویت</Link></div> : <><p className="leading-8">{item.body}</p><a className="button-primary mt-6" href={item.mediaUrl}>مشاهده تصویر</a></>}{offers.has(item.id)&&<Link href={`/fa/gallery/${item.id}`} className="mt-6 font-bold underline">دیدن شرایط و خرید مجوز عکس</Link>}</article>)}</div></main>;
}
