import {db} from '../../lib/db';
import {ProductRatingRepository} from './infrastructure/repository';
import {ServiceReviewRepository} from './infrastructure/service-repository';
import type {RatingSummaries} from './domain/types';
import {correlationId,logEvent} from '../../lib/observability/logging';
export const productRatings=new ProductRatingRepository(db);
export const serviceReviews=new ServiceReviewRepository(db);
export async function catalogRatings(ids:string[]):Promise<RatingSummaries>{
 try{const byProductId:Extract<RatingSummaries,{status:'ready'}>['byProductId']={};for(let offset=0;offset<ids.length;offset+=500){const result=await productRatings.summaries(ids.slice(offset,offset+500));if(result.status!=='ready')return result;Object.assign(byProductId,result.byProductId);}return {status:'ready',byProductId};}
 catch{logEvent('error','rating.catalog_read_failed',{requestId:correlationId(null)});return {status:'unavailable'};}
}
