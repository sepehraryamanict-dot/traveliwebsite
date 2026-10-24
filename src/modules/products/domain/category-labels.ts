import type {Storefront} from './types';
const travelLabels:Record<string,readonly [string,string]>={
 hiking:['کوهنوردی و پیمایش','Hiking'],camping:['کمپینگ','Camping'],'yoga-sports':['یوگا و ورزش','Yoga & Sports'],'water-sports':['ورزش‌های آبی','Water Sports'],'gadgets-tools':['گجت‌ها و ابزار','Gadgets & Tools'],
 'hiking-boots':['بوت کوهنوردی','Hiking Boots'],windstoppers:['وینداستاپر','Windstoppers'],'hiking-pants':['شلوار کوهنوردی','Hiking Pants'],'trekking-shoes':['کفش ترکینگ','Trekking Shoes'],gaiters:['گتر','Gaiters'],'trekking-poles':['باتوم','Trekking Poles'],
 tents:['چادر','Tents'],'sleeping-bags':['کیسه خواب','Sleeping Bags'],'tables-chairs':['میز و صندلی','Tables & Chairs'],cookware:['لوازم آشپزی','Cookware'],backpacks:['کوله','Backpacks'],'camping-footwear':['کفش','Camping Footwear'],'camping-clothing':['لباس','Camping Clothing'],'sleeping-mats':['زیرانداز','Sleeping Mats'],lighting:['روشنایی','Lighting'],'camping-tools':['ابزار','Camping Tools'],
 fishing:['ماهیگیری','Fishing'],paddleboards:['پدل‌برد','Paddleboards'],surfing:['موج‌سواری','Surfing'],swimming:['شنا','Swimming'],boats:['قایق','Boats'],
};
const jeweliLabels:Record<string,readonly [string,string]>={necklaces:['گردنبندها','Necklaces'],earrings:['گوشواره‌ها','Earrings'],bracelets:['دستبندها','Bracelets'],rings:['انگشترها','Rings'],other:['سایر زیورآلات','Other'],collections:['کالکشن‌ها','Collections']};
/** Presentation only: never rewrite taxonomy IDs, persisted names or publication snapshots. */
export function categoryDisplayName(category:{storefront:Storefront;slug:string;name:string},locale:'fa'|'en'='fa'):string{
 const labels=category.storefront==='TRAVEL_SHOP'?travelLabels[category.slug]:category.storefront==='JEWELI'?jeweliLabels[category.slug]:undefined;
 // Respect custom editorial names instead of silently overwriting them with a dictionary.
 if(!labels||!labels.includes(category.name))return category.name;
 return labels[locale==='en'?1:0];
}
