import Image from 'next/image';
import Link from 'next/link';
import {db} from '../../lib/db';
import {editorialRepository} from '../../modules/ratings/editorial-runtime';
import {projectPublishedProduct} from '../../modules/products/infrastructure/published';
import {visibleSupplyIds} from '../../modules/partners/infrastructure/visibility';
import type {PublicProduct} from '../../modules/products/domain/types';

/** Candidates are read in bounded batches; the public editorial policy grants eligibility. */
export async function readSouvenirEliPicks():Promise<PublicProduct[]> {
  const eli=process.env.ELI_APPROVER_USER_ID;
  if(!eli)return [];
  const picks:PublicProduct[]=[],seen=new Set<string>();
  let cursor:string|undefined;
  while(picks.length<6){
    const rows=await db.productEditorial.findMany({
      where:{kind:'CLAIM',product:{storefront:'SOUVENIR_SHOP',state:{not:'Archived'},publishedAt:{not:null},publishedRevisionId:{not:null}},publishedRevision:{is:{state:'PUBLISHED',actorId:eli,OR:[{definition:{path:['input','type'],equals:'ELI_CHOICE'}},{definition:{path:['input','type'],equals:'ELI_PREMIUM'}}]}}},
      include:{product:{include:{publishedRevision:true}}},orderBy:{id:'asc'},take:24,...(cursor?{cursor:{id:cursor},skip:1}:{})
    });
    if(!rows.length)break;
    cursor=rows[rows.length-1].id;
    const products=rows.flatMap(row=>{
      if(seen.has(row.productId))return [];
      seen.add(row.productId);
      const p=projectPublishedProduct(row.product);
      return p?.souvenir&&!(process.env.NODE_ENV==='production'&&p.seedOnly)?[p]:[];
    });
    if(products.length){
      const visible=await visibleSupplyIds(db,'PRODUCT',products.map(p=>p.id));
      const candidates=products.filter(p=>visible.has(p.id));
      if(candidates.length){
        const editorial=await editorialRepository.publicProducts(candidates.map(p=>p.id));
        for(const p of candidates){
          const view=editorial.get(p.id);
          if(view?.status==='ready'&&view.claims.some(c=>c.type==='ELI_CHOICE'||c.type==='ELI_PREMIUM'))picks.push(p);
          if(picks.length===6)break;
        }
      }
    }
    if(rows.length<24)break;
  }
  return picks;
}

export async function SouvenirEliPicks(){
  let products:PublicProduct[]|null=null;
  try{products=await readSouvenirEliPicks();}catch{/* Never substitute unverified products. */}
  return <section id="eli-picks" className="souvenir-container scroll-mt-6 border-t border-[#d6ccbc] py-12" aria-labelledby="souvenir-eli-picks-title">
    <h2 id="souvenir-eli-picks-title" className="text-3xl font-bold">منتخب الی</h2>
    <p className="mt-4 leading-8">انتخاب‌هایی با نشان معتبر «انتخاب الی» یا «انتخاب ممتاز الی»؛ دامنه بررسی و توضیح هر نشان را در صفحه محصول بخوانید.</p>
    {products===null?<p role="status" className="mt-6">انتخاب‌های الی موقتاً در دسترس نیستند. کمی بعد دوباره بررسی کنید.</p>:products.length?<ul className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{products.map(p=><li key={p.id} className="overflow-hidden rounded-2xl border border-[#d6ccbc] bg-white"><Link className="block p-5" href={`/fa/souvenirs/${p.slug}`}>{p.mediaUrl&&<Image src={p.mediaUrl} alt={p.title} width={400} height={300} unoptimized className="mb-4 aspect-[4/3] w-full object-contain"/>}<h3 className="text-xl font-bold">{p.title}</h3><span className="mt-4 inline-block underline">دیدن محصول و ارزیابی الی</span></Link></li>)}</ul>:<p role="status" className="mt-6 rounded-2xl border border-[#d6ccbc] p-6 leading-8">هنوز سوغاتی با نشان معتبر انتخاب الی منتشر نشده است. پس از تأیید و انتشار توسط الی، محصولات اینجا نمایش داده می‌شوند.</p>}
  </section>;
}
