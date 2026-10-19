import {notFound} from 'next/navigation';
import {publishedCollection} from '../../../../../modules/collections/infrastructure/published';
import {CollectionView} from '../../../../../components/collections/collection-view';
import {pageMetadata} from '../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const {slug}=await params;const result=await publishedCollection(slug);if(!result)notFound();return pageMetadata(`/fa/jeweli/collections/${slug}`,result.collection.title);}
export default async function CollectionPage({params}:Props){const {slug}=await params;const result=await publishedCollection(slug);if(!result)notFound();return <CollectionView {...result}/>;}
