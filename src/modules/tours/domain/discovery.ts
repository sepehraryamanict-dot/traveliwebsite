import {tourSections,type TourSchedule,type TourSection,type TourQuery,type PublicTour,type TourSectionPage} from './types';
export function classifySchedules(schedules:TourSchedule[],now:Date):Record<TourSection,TourSchedule[]>{
 const result:Record<TourSection,TourSchedule[]>={upcoming:[],active:[],completed:[],undated:[],cancelled:[]};
 for(const s of schedules)result[s.status==='CANCELLED'?'cancelled':Date.parse(s.endsAt)<=+now?'completed':Date.parse(s.startsAt)<=+now?'active':'upcoming'].push(s);
 return result;
}
export function buildTourSections(items:PublicTour[],query:TourQuery,now:Date):TourSectionPage[]{
 if(query.invalid)return [];
 const filtered=items.filter(x=>(!query.category||x.tour?.category===query.category)&&(!query.q||[x.title,x.body,x.tour?.destination].join(' ').toLocaleLowerCase('fa').includes(query.q.toLocaleLowerCase('fa'))));
 return tourSections.map(section=>{
  const entries=filtered.flatMap(tour=>{const schedules=classifySchedules(tour.tour?.schedules??[],now)[section];return schedules.length||(section==='undated'&&!tour.tour?.schedules.length)?[{tour,schedules}]:[];});
  const time=(entry:typeof entries[number])=>section==='completed'?Math.max(...entry.schedules.map(s=>Date.parse(s.endsAt))):entry.schedules.length?Math.min(...entry.schedules.map(s=>Date.parse(s.startsAt))):+entry.tour.publishedAt;
  entries.sort((a,b)=>(section==='completed'||section==='undated'?time(b)-time(a):time(a)-time(b))||a.tour.id.localeCompare(b.tour.id));
  const total=entries.length,pageCount=Math.max(1,Math.ceil(total/12)),page=Math.min(query[`${section}Page`],pageCount);
  return {section,total,page,pageCount,items:entries.slice((page-1)*12,page*12)};
 });
}
