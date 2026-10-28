import {ServiceReviews} from '../../../../components/ratings/service-reviews';
import { notFound } from 'next/navigation';
import { StayDetail } from '../../../../components/accommodations/stay-detail';
import { readPublishedStay } from '../../../../modules/accommodations/infrastructure/published';
import { pageMetadata } from '../../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { const { slug } = await params; const item = await readPublishedStay(slug); if (!item) notFound(); return pageMetadata(`/fa/stays/${item.slug}`, item.title); }
export default async function Stay({ params }: Props) { const { slug } = await params; const item = await readPublishedStay(slug); if (!item) notFound(); return <StayDetail item={item} reviews={<ServiceReviews target={{kind:'STAY',id:item.id}}/>} />; }
