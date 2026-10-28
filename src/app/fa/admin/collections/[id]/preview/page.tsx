import {notFound} from 'next/navigation';
import {CollectionView} from '../../../../../../components/collections/collection-view';
import {collectionAdminActor} from '../../../../../../modules/collections/infrastructure/admin';
import {collectionService} from '../../../../../../modules/collections/infrastructure';
import {publishedProducts} from '../../../../../../modules/products/infrastructure/published';
export const dynamic='force-dynamic';
export const metadata={title:'پیش‌نمایش کالکشن',robots:{index:false,follow:false}};
export default async function CollectionPreview({params}:{params:Promise<{id:string}>}){
 const actor=await collectionAdminActor();const {id}=await params;const collection=await collectionService.get(actor,id).catch(error=>{if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;});
 const rows=new Map((await publishedProducts('JEWELI')).map(product=>[product.id,product]));
 return <CollectionView preview collection={{...collection,publishedAt:collection.publishedAt??new Date()}} products={collection.productIds.flatMap(id=>rows.has(id)?[rows.get(id)!]:[])}/>;
}
