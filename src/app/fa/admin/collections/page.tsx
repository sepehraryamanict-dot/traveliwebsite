import Link from 'next/link';
import {CollectionForm} from '../../../../components/collections/collection-form';
import {collectionAdminActor} from '../../../../modules/collections/infrastructure/admin';
import {collectionService} from '../../../../modules/collections/infrastructure';
import {productService,catalogMediaOptions} from '../../../../modules/products/infrastructure';
import {pageMetadata} from '../../../../modules/seo/metadata';
export const dynamic='force-dynamic';
export const metadata=pageMetadata('/fa/admin/collections','مدیریت کالکشن‌های جوولی');
export default async function CollectionsManager(){
 const actor=await collectionAdminActor();const [collections,products,media]=await Promise.all([collectionService.list(actor),productService.list(actor,'JEWELI'),catalogMediaOptions('JEWELI')]);
 return <main id="main" className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت کالکشن‌های جوولی</h1><p className="mt-5 leading-8">کالکشن محصولات چند دسته را کنار هم قرار می‌دهد. ذخیره پیش‌نویس به معنای انتشار نیست.</p><CollectionForm products={products} media={media}/><h2 className="mt-12 text-2xl font-bold">کالکشن‌های ثبت‌شده</h2>{collections.length?<ul className="mt-5 grid gap-4">{collections.map(collection=><li key={collection.id}><Link className="underline" href={`/fa/admin/collections/${collection.id}`}>{collection.title}</Link> · {collection.state} · نسخه {collection.version}</li>)}</ul>:<p className="mt-5">هنوز کالکشنی ثبت نشده است.</p>}</main>;
}
