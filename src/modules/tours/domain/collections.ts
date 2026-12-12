import type {PublicTour} from './types';

export const tourCollections = [
 {slug:'last-minute',title:'تورهای لحظه‌آخری',headline:'برای یک سفر ناگهانی آماده‌ای؟',description:'پیشنهادهایی برای وقتی که دلت همین حالا سفر می‌خواهد.',action:'دیدن لحظه‌آخری‌ها'},
 {slug:'short-trips',title:'سفرهای کوتاه و آخر هفته',headline:'یک آخر هفته، دور از روزمرگی',description:'چند روز فاصله؛ یک تجربه تازه.',action:'کشف سفرهای کوتاه'},
 {slug:'seasonal',title:'پیشنهادهای فصل',headline:'این فصل، مقصد تازه‌ای دارد',description:'سفرهایی با حال‌وهوای روزهای پیش رو.',action:'دیدن پیشنهادهای فصل'},
 {slug:'offroad-camping',title:'آفرود و کمپینگ',headline:'از جاده فاصله بگیر، به طبیعت نزدیک شو',description:'مسیرهای ماجراجویانه و شب‌هایی زیر آسمان باز.',action:'کشف آفرود و کمپینگ'},
 {slug:'glamping',title:'گلمپینگ',headline:'طبیعت را با آسودگی تجربه کن',description:'اقامتی متفاوت در دل چشم‌اندازهای طبیعی.',action:'دیدن گلمپینگ‌ها'},
 {slug:'international-festivals',title:'فستیوال‌های خارجی',headline:'هم‌سفر یک جشن جهانی شو',description:'موسیقی، فرهنگ و تجربه‌هایی فراتر از مرزها.',action:'کشف فستیوال‌های خارجی'},
] as const;
export type TourCollectionSlug = typeof tourCollections[number]['slug'];
export const getCollection = (slug:string) => tourCollections.find(x=>x.slug===slug);
const normalized=(text:string)=>text.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[‌ـ]/g,' ').toLocaleLowerCase('fa');
export function upcomingTours(items:PublicTour[],now:Date){
 const next=(t:PublicTour)=>Math.min(...(t.tour?.schedules??[]).filter(s=>s.status==='SCHEDULED'&&Date.parse(s.startsAt)>+now&&Date.parse(s.endsAt)>Date.parse(s.startsAt)).map(s=>Date.parse(s.startsAt)));
 return items.filter(x=>Number.isFinite(next(x))).sort((a,b)=>next(a)-next(b)||a.id.localeCompare(b.id));
}
export function collectionTours(items:PublicTour[],slug:TourCollectionSlug,now:Date){
 const season=['بهار','تابستان','پاییز','زمستان'][Math.floor((Number(new Intl.DateTimeFormat('en-US-u-ca-persian',{month:'numeric',timeZone:'Asia/Tehran'}).format(now))-1)/3)];
 return upcomingTours(items,now).filter(item=>{
  const text=normalized([item.title,item.body,item.tour?.destination].join(' '));
  switch(slug){
   case 'last-minute': return /لحظه[ -]*آخری|last[ -]*minute/.test(text);
   case 'short-trips': return /آخر هفته|یک روزه|دو روزه|سفر کوتاه/.test(text);
   case 'seasonal': return text.includes(season)||/پیشنهاد فصل|تور فصلی/.test(text);
   case 'offroad-camping': return /آفرود|افرود|کمپینگ|off.?road|camping/.test(text);
   case 'glamping': return /گلمپینگ|گلمپینک|glamping/.test(text);
   case 'international-festivals': return item.tour?.category==='FESTIVAL_EVENT'&&/خارجی|بین المللی|international/.test(text);
  }
 });
}
