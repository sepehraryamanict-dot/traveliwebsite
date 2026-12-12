import type {PublicProduct} from '../../modules/products/domain/types';
export type EquipmentImage={src:string;alt:string;label:string};
export type EquipmentDetail=EquipmentImage&{copy:string};
export function equipmentSummarySpecs(product:PublicProduct){
 const preferred=product.specifications.filter(spec=>/وزن|ظرفیت|حجم|جنس|weight|capacity|material/i.test(spec.key));
 return (preferred.length?preferred:product.specifications).slice(0,3);
}
export function equipmentProductMedia(product:PublicProduct):{main:EquipmentImage|null;details:EquipmentDetail[];illustrative:boolean}{
 const content=`${product.categorySlug} ${product.title}`;
 const samplePack=/آلپاین|alpine/i.test(product.title)?'technical-backpack-navy-v1.png':/تریل|تِرِیل|trail/i.test(product.title)?'technical-backpack-orange-v1.png':'technical-backpack-approved-v2.png';
 if(product.seedOnly&&/backpack|کوله/.test(content))return {illustrative:true,main:{src:`/images/travel-shop/${samplePack}`,alt:'تصویر نمایشی کوله‌پشتی',label:'نمای محصول'},details:[
  {src:'/images/travel-shop/detail-ripstop-v1.png',label:'پارچه و دوخت',copy:'نمای نزدیک بافت پارچه',alt:'تصویر نمایشی بافت پارچه کوله'},
  {src:'/images/travel-shop/detail-buckle-v1.png',label:'سگک و اتصالات',copy:'نمای نزدیک اتصال بند',alt:'تصویر نمایشی سگک کوله'},
  {src:'/images/travel-shop/detail-mesh-v1.png',label:'پشتی کوله',copy:'نمای نزدیک بافت مشبک',alt:'تصویر نمایشی پشتی کوله'},
  {src:'/images/travel-shop/detail-pocket-v1.png',label:'جیب کمربند',copy:'نمای نزدیک جیب زیپ‌دار',alt:'تصویر نمایشی جیب کوله'},
 ]};
 if(product.seedOnly&&/tent|چادر/.test(content))return {illustrative:true,main:{src:'/images/travel-shop/technical-tent-v1.png',alt:'تصویر نمایشی چادر زیتونی',label:'نمای محصول'},details:[
  {src:'/images/travel-shop/tent-fabric-v1.png',label:'پارچه و دوخت',copy:'جزئیات بافت و درزها',alt:'تصویر نمایشی پارچه و دوخت چادر'},
  {src:'/images/travel-shop/tent-pole-v1.png',label:'تیرک و اتصال',copy:'جزئیات اتصال سازه',alt:'تصویر نمایشی اتصال تیرک چادر'},
  {src:'/images/travel-shop/tent-vent-v1.png',label:'پنجرهٔ تهویه',copy:'جزئیات بخش مشبک',alt:'تصویر نمایشی توری تهویه چادر'},
  {src:'/images/travel-shop/tent-zip-v1.png',label:'زیپ ورودی',copy:'جزئیات ورودی چادر',alt:'تصویر نمایشی زیپ ورودی چادر'},
 ]};
 const sample=product.seedOnly&&(/boot|کفش/.test(content)?'boots':/light|چراغ|روشنایی/.test(content)?'headlamp':null);
 const src=sample?`/images/travel-shop/technical-${sample}-v1.png`:product.mediaUrl;
 return {main:src?{src,alt:sample?'تصویر نمایشی محصول':product.title,label:'نمای محصول'}:null,details:[],illustrative:!!sample};
}
