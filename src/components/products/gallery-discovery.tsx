import Link from 'next/link';
import {catalogHref,type CatalogQuery} from '../../modules/gallery/catalog-domain';
import type {loadGalleryExperience} from '../../modules/gallery/catalog-reader';
import {galleryAccessLabels} from '../../modules/gallery/discovery';
import styles from './gallery-page.module.css';
type Data=NonNullable<Awaited<ReturnType<typeof loadGalleryExperience>>>;
export function GalleryDiscovery({query,data,path='/fa/gallery'}:{query:CatalogQuery;data:Data|null;path?:string}){
 const active=[query.access?{key:'access',label:galleryAccessLabels[query.access]}:null,query.category?{key:'category',label:data?.categories.find(c=>c.slug===query.category)?.name??query.category}:null,query.destination?{key:'destination',label:data?.destinations.find(d=>d.id===query.destination)?.title??'مقصد انتخاب‌شده'}:null,query.tag?{key:'tag',label:query.tag}:null,query.q?{key:'q',label:'جست‌وجو: '+query.q}:null].filter((v):v is {key:string;label:string}=>v!==null);
 return <><form action={path+'#gallery-catalog'} className={styles.filters} role="search" aria-label="جست‌وجو و فیلتر پیشرفته گالری"><label>جست‌وجوی عکس<input type="search" name="q" defaultValue={query.q} maxLength={120}/></label>
 <label>مجموعه<select name="access" defaultValue={query.access??''}><option value="">همه مجموعه‌ها</option><option value="public">عمومی</option><option value="vip">VIP</option><option value="exclusive">اختصاصی</option></select></label>
 <label>موضوع<select name="category" defaultValue={query.category??''}><option value="">همه موضوعات</option>{data?.categories.map(c=><option key={c.id} value={c.slug}>{c.name}</option>)}</select></label>
 <label>مقصد<select name="destination" defaultValue={query.destination??''}><option value="">همه مقصدها</option>{data?.destinations.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
 <label>برچسب<input name="tag" defaultValue={query.tag} maxLength={120} placeholder="شناسهٔ برچسب"/></label>
 <label>مرتب‌سازی<select name="sort" defaultValue={query.sort}><option value="newest">تازه‌ترین</option><option value="oldest">قدیمی‌ترین</option><option value="featured">منتخب الی</option></select></label><button className="button-primary">اعمال فیلترها</button></form>
 <nav className={styles.active} aria-label="فیلترهای فعال کاتالوگ">{active.map(filter=><Link key={filter.key} aria-label={`حذف ${filter.label}`} href={catalogHref({...query,[filter.key]:undefined,page:1},path)}>{filter.label} <span aria-hidden="true">×</span></Link>)}{!!active.length&&<Link href={path+'#gallery-catalog'}>پاک‌کردن فیلترهای کاتالوگ</Link>}</nav></>;
}
export function GalleryPagination({query,total,path='/fa/gallery'}:{query:CatalogQuery;total:number;path?:string}){const pages=Math.ceil(total/12);return pages>1?<nav className={styles.pagination} aria-label="صفحه‌های عکس‌ها">{query.page>1&&<Link href={catalogHref({...query,page:query.page-1},path)}>صفحه قبل</Link>}<span>صفحه {query.page.toLocaleString('fa-IR')} از {pages.toLocaleString('fa-IR')}</span>{query.page<pages&&<Link href={catalogHref({...query,page:query.page+1},path)}>صفحه بعد</Link>}</nav>:null;}

