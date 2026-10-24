import type {RatingSummary} from './types';
export type ServiceTarget={kind:'STAY'|'TOUR'|'EXPERIENCE';id:string};
export type ServiceReviewView={id:string;score:number;body:string|null;visibility:string;version:number;updatedAt:Date;target:ServiceTarget};
export type PublicServiceReview={id:string;score:number;body:string|null;createdAt:string;trustLabel:'تجربهٔ تأییدنشده'};
export type ServicePublicView={status:'ready';summary:RatingSummary;reviews:PublicServiceReview[]}|{status:'unavailable'};
