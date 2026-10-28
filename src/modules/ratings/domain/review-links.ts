export type ReviewContext='purchase'|'service';
export function reviewDetailHref(context:ReviewContext,id:string){return `${context==='service'?'/fa/account/service-reviews':'/fa/account/reviews'}/${encodeURIComponent(id)}`;}
