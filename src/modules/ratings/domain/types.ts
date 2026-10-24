export type RatingWriteInput={score:number;expectedVersion:number;body?:string|null};
export type RatingActor={id:string};
export type RatingAccess={canRate:boolean;reason:'SIGN_IN'|'NOT_DELIVERED'|'UNAVAILABLE'|null;myScore:number|null;version:number};
export type RatingSummary={sum:string;count:number;average:number|null};
export type RatingSummaries={status:'ready';byProductId:Record<string,RatingSummary>}|{status:'unavailable'};
export type RatingQuery={minRating?:number;sort:'default'|'rating'|'rating-count';invalid:boolean};
