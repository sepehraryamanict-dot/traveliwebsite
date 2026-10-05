import { viewerId } from '../../../lib/auth/viewer';
import { galleryItems } from '../../../modules/gallery/service';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/gallery', 'گالری سفر');
export const dynamic = 'force-dynamic';
export default async function Gallery() {
  const items = await galleryItems(await viewerId());
  return <main className="mx-auto max-w-6xl px-6 py-14"><h1 className="text-4xl font-bold">گالری سفر</h1><div className="mt-10 grid gap-6 sm:grid-cols-3">{items.map(item => <article key={item.id} className="rounded-2xl border bg-white p-6"><h2 className="text-2xl font-bold">{item.title}</h2><p className="my-5">{item.publicPreview}</p>{item.locked ? <p className="font-bold">قفل شده</p> : <><p>{item.body}</p><a className="mt-5 block underline" href={item.mediaUrl}>مشاهده تصویر</a></>}</article>)}</div></main>;
}
