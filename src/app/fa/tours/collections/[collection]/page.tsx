import Link from 'next/link';
import {notFound} from 'next/navigation';
import {TourDirectory} from '../../../../../components/tours/tour-directory';
import {collectionTours,getCollection} from '../../../../../modules/tours/domain/collections';
import {parseTourQuery} from '../../../../../modules/tours/domain/validation';
import {buildTourSections} from '../../../../../modules/tours/domain/discovery';
import {readPublishedTours} from '../../../../../modules/tours/infrastructure/published';
export const dynamic='force-dynamic';
type Props={params:Promise<{collection:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({params}:Props){const item=getCollection((await params).collection);return {title:item?item.title+' | TRAVELI':'مجموعه پیدا نشد',robots:{index:false,follow:true}};}
export default async function CollectionPage({params,searchParams}:Props){
 const item=getCollection((await params).collection);if(!item)notFound();
 const query=parseTourQuery(await searchParams);const now=new Date();
 const tours=query.invalid?[]:collectionTours(await readPublishedTours(),item.slug,now);
 const sections=buildTourSections(tours,query,now);
 return <main id="main" className="tours-page"><header className="tour-container tour-collection-header"><Link href="/fa/tours">تور و رویداد</Link><h1>{item.title}</h1><p>{item.description}</p></header><TourDirectory query={query} sections={sections} basePath={'/fa/tours/collections/'+item.slug}/></main>;
}
