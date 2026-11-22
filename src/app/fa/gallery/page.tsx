import { GalleryHero } from '../../../components/products/gallery-hero';
import { viewerId } from '../../../lib/auth/viewer';
import { galleryItems } from '../../../modules/gallery/service';
import { pageMetadata } from '../../../modules/seo/metadata';
import Link from 'next/link';
import {photoOfferReader} from '../../../modules/commerce/infrastructure/photo-runtime';
import {galleryCatalogHref,parseGalleryQuery,galleryAccessLabels,type GalleryAccess} from '../../../modules/gallery/discovery';
import { galleryCategories, type GalleryCategory } from '../../../modules/gallery/categories';
type GalleryProps={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:GalleryProps){
 const query=parseGalleryQuery(await searchParams);
 return pageMetadata('/fa/gallery',galleryHeading(query, 'گالری سفر'),{filtered:query.invalid||!!query.access||!!query.category});
}
function galleryHeading(query: ReturnType<typeof parseGalleryQuery>, fallback: string) {
  if (query.category) return galleryCategories[query.category];
  return query.access ? galleryAccessLabels[query.access] : fallback;
}

export const dynamic = 'force-dynamic';
export default async function Gallery({searchParams}:GalleryProps) {
  const query=parseGalleryQuery(await searchParams);
  const items = query.invalid?[]:await galleryItems(await viewerId(), query.access, query.category);
  const offers = new Set((query.invalid?[]:await photoOfferReader.publicList()).map(offer=>offer.galleryItemId));
  return <main id="main"><GalleryHero /><section id="gallery-catalog" aria-label="مجموعه تصاویر گالری" className="mx-auto max-w-6xl scroll-mt-6 px-6 py-14"><h2 className="text-3xl font-bold">{galleryHeading(query, 'روایت‌های تصویری')}</h2><nav className="mt-7 flex flex-wrap gap-2" aria-label="موضوع عکس‌ها">
    <Link className="rounded-full border border-line px-4 py-2" href={galleryCatalogHref({ access: query.access })} aria-current={!query.category && !query.invalid ? 'page' : undefined}>همه دسته‌ها</Link>
    {(Object.entries(galleryCategories) as [GalleryCategory, string][]).map(([category, label]) => (
      <Link key={category} className={`rounded-full border border-line px-4 py-2 ${query.category === category ? 'bg-primary-soft font-bold' : ''}`} href={galleryCatalogHref({ access: query.access, category })} aria-current={query.category === category ? 'page' : undefined}>{label}</Link>
    ))}
  </nav><nav className="mt-7 flex flex-wrap gap-3" aria-label="سطح عضویت عکس‌ها"><Link href={galleryCatalogHref({ category: query.category })} aria-current={!query.access&&!query.invalid?'page':undefined} className="rounded-full border border-line px-5 py-3 font-bold">همه سطح‌ها</Link>{(Object.entries(galleryAccessLabels) as [GalleryAccess,string][]).map(([access,label])=><Link key={access} href={galleryCatalogHref({ access, category: query.category })} aria-current={query.access===access?'page':undefined} className={`rounded-full border border-line px-5 py-3 font-bold ${query.access===access?'bg-primary-soft':''}`}>{label}</Link>)}</nav>{query.invalid?<p role="alert" className="surface-card mt-8 p-6">فیلتر گالری معتبر نیست. <Link href="/fa/gallery" className="underline">نمایش همه تصاویر</Link></p>:items.length===0?<p role="status" className="surface-card mt-8 p-6">هنوز تصویری در این دسته ثبت نشده است. <Link href="/fa/gallery" className="underline">نمایش همه تصاویر</Link></p>:null}<div className="mt-10 grid gap-6 sm:grid-cols-3">{items.map(item => <article key={item.id} id={`gallery-${item.id}`} className="surface-card flex scroll-mt-8 flex-col p-7"><div aria-hidden="true" className={`mb-6 h-2 w-12 rounded-full ${item.locked ? 'bg-secondary' : 'bg-primary'}`} /><h2 className="text-2xl font-bold">{item.title}</h2><p className="my-5 leading-8 text-muted">{item.publicPreview}</p>{item.locked ? <div className="mt-auto rounded-2xl bg-surface p-5"><p className="font-bold">قفل شده</p><p className="mt-2 text-sm leading-7 text-muted">این روایت با عضویت دارای دسترسی باز می‌شود.</p><Link className="mt-4 inline-block font-bold underline underline-offset-4" href="/fa/plans">مشاهده طرح‌های عضویت</Link></div> : <><p className="leading-8">{item.body}</p><a className="button-primary mt-6" href={item.mediaUrl}>مشاهده تصویر</a></>}{offers.has(item.id)&&<Link href={`/fa/gallery/${item.id}`} className="mt-6 font-bold underline">دیدن شرایط و خرید مجوز عکس</Link>}</article>)}</div></section></main>;
}
