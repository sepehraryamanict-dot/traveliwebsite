import {ServiceReviews} from '../../../../components/ratings/service-reviews';
import {TourDetailView} from '../../../../components/tours/tour-detail';
import {getPublishedTour} from '../../../../modules/tours/infrastructure/published';
import {readTourExperienceLinks} from '../../../../modules/tours/infrastructure/references';
import {tourStructuredData} from '../../../../modules/tours/seo';
import {db} from '../../../../lib/db';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await getPublishedTour(slug);
  if (!content) notFound();
  return pageMetadata(`/fa/tours/${slug}`, content.title);
}
export default async function TourDetail({ params }: { params: Promise<{ slug: string }> }) { const item=await getPublishedTour((await params).slug);if(!item)notFound();const links=await readTourExperienceLinks(item.tour?.experienceIds??[],db);return <><TourDetailView now={new Date()} item={item} links={links} reviews={<ServiceReviews target={{kind:'TOUR',id:item.id}}/>}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:tourStructuredData(item,process.env.APP_URL??'http://localhost:3000')}}/></>; }
