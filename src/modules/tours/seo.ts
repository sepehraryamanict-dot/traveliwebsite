import type {PublicTour} from './domain/types';
export function tourStructuredData(item:PublicTour,origin:string):string{
 const base={'@context':'https://schema.org',url:new URL('/fa/tours/'+item.slug,origin).href,name:item.title,description:item.body,inLanguage:'fa'};
 const schedules=item.tour?.schedules??[];
 const data=schedules.length?{'@context':'https://schema.org','@graph':schedules.map(s=>({...base,'@type':'Event','@id':base.url+'#'+encodeURIComponent(s.id),startDate:s.startsAt,endDate:s.endsAt,eventStatus:'https://schema.org/'+(s.status==='CANCELLED'?'EventCancelled':'EventScheduled'),...(item.tour?.destination?{location:{'@type':'Place',name:item.tour.destination}}:{})}))}:{...base,'@type':'WebPage'};
 return JSON.stringify(data).replace(/</g,'\\u003c');
}
