import Link from 'next/link';
import {GalleryPreview} from './gallery-preview';
import type {galleryItemWithoutOffer} from '../../modules/gallery/service';
import type {CatalogPhoto} from '../../modules/gallery/catalog-reader';
import {catalogHref} from '../../modules/gallery/catalog-domain';
import {galleryAccessLabels} from '../../modules/gallery/discovery';
type Item=NonNullable<Awaited<ReturnType<typeof galleryItemWithoutOffer>>>|CatalogPhoto;
export function GalleryPhotoDetail({item}:{item:Item}){
 const src='mediaUrl'in item?item.mediaUrl:undefined;
 return <main id="main" className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/gallery#gallery-catalog" className="underline">بازگشت به گالری</Link><h1 className="my-8 text-3xl font-bold">{item.title}</h1>
 {src&&<GalleryPreview src={src} title={item.title} detailHref={`/fa/gallery/${encodeURIComponent(item.id)}`} detail/>}
 {item.locked&&<section className="surface-card my-6 p-8" aria-label="دسترسی به تصویر"><p className="text-xl font-bold">قفل شده</p><p className="my-5 leading-8">مشاهدهٔ این اثر به دسترسی عضویت نیاز دارد. عضویت به‌تنهایی مجوز دریافت اصل عکس نیست.</p><Link href="/fa/plans" className="button-primary">مشاهده طرح‌های عضویت</Link></section>}
 <section className="py-8 leading-9" aria-label="درباره عکس"><p>{item.publicPreview}</p>{!item.locked&&<p className="mt-5 whitespace-pre-wrap">{item.body}</p>}
 {'access'in item&&<><dl className="my-8 grid gap-4 sm:grid-cols-2"><div><dt className="font-bold">مجموعه</dt><dd>{galleryAccessLabels[item.access]}</dd></div>{item.categoryName&&<div><dt className="font-bold">موضوع</dt><dd><Link className="underline" href={catalogHref({category:item.category??undefined})}>{item.categoryName}</Link></dd></div>}{item.captureDate&&<div><dt className="font-bold">تاریخ ثبت</dt><dd>{new Date(item.captureDate).toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran'})}</dd></div>}{item.camera&&<div><dt className="font-bold">دوربین</dt><dd>{item.camera}</dd></div>}{item.lens&&<div><dt className="font-bold">لنز</dt><dd>{item.lens}</dd></div>}</dl>{item.primaryDestinationId&&<Link className="inline-flex min-h-12 items-center underline" href={catalogHref({destination:item.primaryDestinationId})}>دیدن عکس‌های همین مقصد</Link>}<nav className="my-6 flex flex-wrap gap-5" aria-label="برچسب‌های عکس">{item.tags.map(tag=><Link key={tag} href={catalogHref({tag})}>#{tag}</Link>)}</nav></>}
 <p className="mt-6 text-muted">در حال حاضر مجوزی برای خرید این اثر عرضه نشده است.</p></section></main>;
}
