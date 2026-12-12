// Shared by the public navigation and every Jeweli page.
export const traveliEditorialGroups = {
 traveli:{label:'جهان تراولی',links:[['درباره تراولی','/fa/about','نگاه، مسیر و تعهدهای ما'],['درباره الی','/fa/about-eli','داستان و نگاه الی'],['ارتباط با تراولی','/fa/contact','پرسش، پیشنهاد و همکاری'],['مسئولیت اجتماعی','/fa/social-responsibility','همراه الی، برای طبیعت و مردم']]},
 discover:{label:'مجله تراولی',links:[['روایت‌ها','/fa/journeys','دفترهای کتابخانه سفر'],['تجربه‌ها','/fa/experiences','نگاه‌هایی از دل سفر'],['اخبار سفر','/fa/news','تازه‌های دنیای سفر']]},
} as const;
export type TraveliEditorialGroup=keyof typeof traveliEditorialGroups;
