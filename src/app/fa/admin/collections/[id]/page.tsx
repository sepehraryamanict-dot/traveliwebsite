import Link from 'next/link';
import {notFound} from 'next/navigation';
import {CollectionForm,CollectionWorkflow} from '../../../../../components/collections/collection-form';
import {collectionAdminActor} from '../../../../../modules/collections/infrastructure/admin';
import {collectionService} from '../../../../../modules/collections/infrastructure';
import {productService,catalogMediaOptions} from '../../../../../modules/products/infrastructure';
import {pageMetadata} from '../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';
export const metadata=pageMetadata('/fa/admin/collections','ویرایش کالکشن');
export default async function CollectionEditor({params}:{params:Promise<{id:string}>}){
 const actor=await collectionAdminActor();const {id}=await params;
 const collection=await collectionService.get(actor,id).catch(error=>{if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;});
 const [products,media]=await Promise.all([productService.list(actor,'JEWELI'),catalogMediaOptions('JEWELI')]);
 return <main id="main" className="mx-auto max-w-5xl px-6 py-12"><Link className="underline" href="/fa/admin/collections">مدیریت کالکشن‌ها</Link><h1 className="mt-7 text-3xl font-bold">ویرایش {collection.title}</h1><CollectionWorkflow collection={collection}/><CollectionForm key={`${id}:${collection.version}`} collection={collection} products={products} media={media}/></main>;
}
