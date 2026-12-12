export const eliPhotoBriefs = {
 hero:{number:1,label:'پرتره اصلی الی',ratio:'۴:۵ عمودی',aspect:'4 / 5',description:'پرتره طبیعی الی در محیط سفر؛ صورت واضح، نور ملایم و ارتباط چشمی با دوربین.'},
 heroSecondary:{number:2,label:'لحظه‌ای در دل سفر',ratio:'۳:۲ افقی',aspect:'3 / 2',description:'الی در حال قدم‌زدن یا تماشای مقصد؛ قاب باز و طبیعی، با حضور محیط اطراف.'},
 story:{number:3,label:'شروع یک مسیر',ratio:'۴:۵ عمودی',aspect:'4 / 5',description:'عکس واقعی از یک سفر قدیمی یا اتفاقی که در داستان شروع مسیر الی تعریف می‌شود.'},
 perspective:{number:4,label:'آدم‌ها و زندگی مقصد',ratio:'۱۶:۹ افقی',aspect:'16 / 9',description:'گفت‌وگوی طبیعی الی با میزبان یا هنرمند محلی، همراه با جزئیات محیط و زندگی مقصد.'},
 activities:{number:5,label:'الی هنگام روایت‌کردن',ratio:'۳:۲ افقی',aspect:'3 / 2',description:'الی در حال عکاسی یا یادداشت‌برداری در سفر؛ تمرکز بر فعالیت واقعی و ابزار مورد استفاده.'},
 selection:{number:6,label:'تجربه، پیش از پیشنهاد',ratio:'۴:۳ افقی',aspect:'4 / 3',description:'الی هنگام استفاده واقعی از یک وسیله سفر؛ محصول، شرایط استفاده و دست‌ها واضح باشند.'},
 responsibility:{number:7,label:'همراهی در عمل',ratio:'۳:۲ افقی',aspect:'3 / 2',description:'عکس مستند الی در درختکاری یا پاکسازی طبیعت؛ فعالیت واقعی و مشارکت افراد دیده شود.'},
} as const;
export type EliPhotoSlot=keyof typeof eliPhotoBriefs;
