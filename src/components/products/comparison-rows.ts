import type {ComparisonItem} from '../../modules/products/application/comparison';
import {formatProductPrice} from '../../modules/seo/product-data';
import {claimLabels} from '../../modules/ratings/domain/editorial';
import {categoryDisplayName} from '../../modules/products/domain/category-labels';
export function comparisonRows(items:ComparisonItem[]):string[][]{
 const row=(label:string,get:(item:ComparisonItem)=>string|undefined)=>[label,...items.map(i=>get(i)||'ثبت نشده')];
 const criteria=new Map<string,string>();
 for(const i of items)if(i.editorial.status==='ready'&&i.editorial.evaluation)for(const c of i.editorial.evaluation.profile.criteria.filter(c=>c.active))criteria.set(c.id,c.label);
 const rows=[row('دسته',i=>categoryDisplayName({storefront:i.product.storefront,slug:i.product.categorySlug,name:i.product.categoryName})),row('قیمت',i=>formatProductPrice(i.product.priceMinor,i.product.currency)??undefined),row('نظر خریداران',i=>!i.rating?'موقتاً در دسترس نیست':i.rating.count?`${i.rating.average?.toLocaleString('fa-IR')} از ۵ · ${i.rating.count} ارزیابی`:'ثبت نشده (بدون نظر)'),row('امتیاز مستقل الی',i=>i.editorial.status==='ready'&&i.editorial.evaluation?`${i.editorial.evaluation.overall.toLocaleString('fa-IR')} از ۵ · نسخه ${i.editorial.evaluation.profileVersion}`:undefined),row('نشان‌ها و دامنه',i=>i.editorial.status==='ready'?i.editorial.claims.map(c=>`${claimLabels[c.type]}: ${c.scope}؛ ${c.explanation}`).join('؛ '):undefined),row('کاربرد بررسی الی',i=>i.editorial.status==='ready'?i.editorial.evaluation?.targetUse:undefined),row('تاریخ آخرین بررسی رسانه‌ای',i=>i.editorial.status==='ready'?i.editorial.media.map(m=>`${m.publishedDate} (${m.stage})`).sort().at(-1):undefined),row('موجودی',i=>i.availability.canAdd?'قابل افزودن به سبد':'فعلاً قابل خرید نیست'),row('ضمانت',i=>i.product.warranty)];
 for(const [id,label] of criteria)rows.push(row('معیار الی: '+label,i=>{const e=i.editorial.status==='ready'?i.editorial.evaluation:null,c=e?.profile.criteria.find(c=>c.id===id),s=e?.scores.find(s=>s.criterionId===id);return c?`${s?.notApplicable?'نامرتبط':s?.score!=null?`${s.score} از ۵`:'ارزیابی نشده'} · وزن ${c.weight}٪ · نسخه ${e!.profileVersion}`:undefined;}));
 for(const key of new Set(items.flatMap(i=>i.product.specifications.map(s=>s.key))))rows.push(row(key,i=>i.product.specifications.find(s=>s.key===key)?.value));
 if(items.some(i=>i.product.storefront==='SOUVENIR_SHOP'||i.product.souvenir))rows.push(row('مقصد سوغات',i=>i.product.souvenir?.destinationName),row('سازنده',i=>i.product.souvenir?.maker),row('روش تولید',i=>i.product.souvenir?.productionMethod),row('مواد تشکیل‌دهنده',i=>i.product.souvenir?.food?.ingredients),row('مواد حساسیت‌زا',i=>i.product.souvenir?.food?.allergens),row('وزن خالص',i=>i.product.souvenir?.food?.netWeight),row('ماندگاری',i=>i.product.souvenir?.food?.bestBeforeOrShelfLife),row('وضعیت اصالت مبدأ',i=>i.product.souvenir?i.product.souvenir.authenticityStatus==='VERIFIED'?'تأییدشده در اطلاعات مبدأ؛ مستقل از نشان الی':'هنوز تأیید نشده':undefined));
 return rows;
}

export function rowHasDifferences(values: string[]): boolean { return values.length > 1 && values.some(value => value !== values[0]); }
