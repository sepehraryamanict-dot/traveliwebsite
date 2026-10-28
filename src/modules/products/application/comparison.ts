import {Prisma,type PrismaClient} from '@prisma/client';
import {parseComparisonIds,assertComparable} from '../domain/comparison';
import {projectPublishedProduct} from '../infrastructure/published';
import {availabilities,type Availability} from '../../commerce/infrastructure/eligibility';
import {ProductRatingRepository} from '../../ratings/infrastructure/repository';
import {EditorialRepository} from '../../ratings/infrastructure/editorial-repository';
import type {PublicProduct} from '../domain/types';
import type {ProductEditorialView} from '../../ratings/domain/editorial';
import type {RatingSummary} from '../../ratings/domain/types';
import {publicSupplyPredicate,visibleSupplyIds} from '../../partners/infrastructure/visibility';
export type ComparisonItem={product:PublicProduct;availability:Availability;rating:RatingSummary|null;editorial:ProductEditorialView};
export type ComparisonData={status:'ready'|'selecting'|'invalid';items:ComparisonItem[];candidates:PublicProduct[]};
export class ComparisonReader{
 constructor(private client:PrismaClient,private eliUserId?:string){}
 async read(input:unknown):Promise<ComparisonData>{
  const ids=parseComparisonIds(input);
  const rows=await this.client.product.findMany({where:{id:{in:ids},storefront:{in:['TRAVEL_SHOP','SOUVENIR_SHOP']},state:{not:'Archived'},publishedRevisionId:{not:null}},include:{publishedRevision:true}});
  const visible=await visibleSupplyIds(this.client,'PRODUCT',ids);
  const products=rows.filter(r=>visible.has(r.id)).flatMap(row=>{const p=projectPublishedProduct(row);return p&&!(process.env.NODE_ENV==='production'&&p.seedOnly)?[p]:[];});
  if(products.length!==ids.length)return {status:'invalid',items:[],candidates:[]};
  const ordered=ids.map(id=>products.find(p=>p.id===id)!);
  if(ids.length>=2)try{assertComparable(ordered);}catch{return {status:'invalid',items:[],candidates:[]};}
  const first=ordered[0];
  const visibility=await publicSupplyPredicate(this.client,'PRODUCT',Prisma.sql`p.id`);
  const candidateIds=await this.client.$queryRaw<{id:string}[]>(Prisma.sql`SELECT p.id FROM "Product" p JOIN "ProductRevision" r ON r.id=p."publishedRevisionId" AND r."productId"=p.id WHERE p.state<>'Archived' AND p."publishedAt" IS NOT NULL AND p."publishedSlug" IS NOT NULL AND ${first?Prisma.sql`p.storefront=${first.storefront}::"ProductStorefront" AND r.definition->>'categoryId'=${first.categoryId}`:Prisma.sql`p.storefront IN ('TRAVEL_SHOP','SOUVENIR_SHOP')`} AND ${visibility} ${process.env.NODE_ENV==='production'?Prisma.sql`AND coalesce((r.definition->>'seedOnly')::boolean,false)=false`:Prisma.empty} ORDER BY p."publishedAt" DESC,p.id ASC LIMIT 24`);
  const candidateRows=await this.client.product.findMany({where:{id:{in:candidateIds.map(r=>r.id)}},include:{publishedRevision:true}});
  const candidates=candidateIds.flatMap(r=>{const row=candidateRows.find(p=>p.id===r.id),p=row&&projectPublishedProduct(row);return p?[p]:[];});
  const [stock,summaries,editorial]=await Promise.all([availabilities(this.client,ids),new ProductRatingRepository(this.client).summaries(ids),new EditorialRepository(this.client,{eliUserId:this.eliUserId}).publicProducts(ids)]);
  return {status:ids.length>=2?'ready':'selecting',candidates,items:ordered.map(product=>({product,availability:stock.get(product.id)!,rating:summaries.status==='ready'?(summaries.byProductId[product.id]??{sum:'0',count:0,average:null}):null,editorial:editorial.get(product.id)??{status:'unavailable'}}))};
 }
}
