import {productRatings} from '../../modules/ratings/runtime';
import {correlationId,logEvent} from '../../lib/observability/logging';
import {ReviewList} from './review-list';
export async function ProductReviews({productId}:{productId:string}){const data=await productRatings.publicView(productId).catch(()=>{logEvent('error','rating.public_read_failed',{requestId:correlationId(null)});return null;});return <ReviewList data={data}/>;}
