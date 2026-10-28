import Link from 'next/link';
import {catalogPageHref} from '../../modules/products/domain/pagination';
export function CatalogPager({base,filters,result}:{base:string;filters:Record<string,string|string[]|undefined>;result:{page:number;pageCount:number;total:number}}){
 if(result.pageCount<=1&&result.page===1)return null;
 if(result.page>result.pageCount)return result.total?<nav aria-label="صفحه‌بندی محصولات" className="mt-8 text-center"><Link className="button-primary" href={catalogPageHref(base,filters,1)}>بازگشت به صفحهٔ اول</Link></nav>:null;
 const number=new Intl.NumberFormat('fa-IR');return <nav aria-label="صفحه‌بندی محصولات" className="mt-8 flex flex-wrap items-center justify-center gap-5">
  {result.page>1&&<Link className="button-primary" href={catalogPageHref(base,filters,result.page-1)}>صفحهٔ قبل</Link>}
  <p>صفحهٔ {number.format(result.page)} از {number.format(result.pageCount)}</p>
  {result.page<result.pageCount&&result.page<10000&&<Link className="button-primary" href={catalogPageHref(base,filters,result.page+1)}>صفحهٔ بعد</Link>}
 </nav>;
}
