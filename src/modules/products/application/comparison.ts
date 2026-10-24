import type {PrismaClient} from '@prisma/client';
import {parseComparisonIds,assertComparable} from '../domain/comparison';
import {projectPublishedProduct} from '../infrastructure/published';
import {availabilities,type Availability} from '../../commerce/infrastructure/eligibility';
import {ProductRatingRepository} from '../../ratings/infrastructure/repository';
import {EditorialRepository} from '../../ratings/infrastructure/editorial-repository';
import type {PublicProduct} from '../domain/types';
import type {ProductEditorialView} from '../../ratings/domain/editorial';
import type {RatingSummary} from '../../ratings/domain/types';
export type ComparisonItem={product:PublicProduct;availability:Availability;rating:RatingSummary|null;editorial:ProductEditorialView};
export type ComparisonData={status:'ready'|'selecting'|'invalid';items:ComparisonItem[];candidates:PublicProduct[]};
export class ComparisonReader{
 constructor(private client:PrismaClient,private eliUserId?:string){}
 async read(input:unknown):Promise<ComparisonData>{
  const ids=parseComparisonIds(input);
  const rows=await this.client.product.findMany({where:{id:{in:ids},storefront:{in:['TRAVEL_SHOP','SOUVENIR_SHOP']},state:{not:'Archived'},publishedRevisionId:{not:null}},include:{publishedRevision:true}});
  const products=rows.flatMap(row=>{const p=projectPublishedProduct(row);return p&&!(process.env.NODE_ENV==='production'&&p.seedOnly)?[p]:[];});
  if(products.length!==ids.length)return {status:'invalid',items:[],candidates:[]};
  const ordered=ids.map(id=>products.find(p=>p.id===id)!);
  if(ids.length>=2)try{assertComparable(ordered);}catch{return {status:'invalid',items:[],candidates:[]};}
  const first=ordered[0];
  const candidates=(await this.client.product.findMany({where:{storefront:first?.storefront??{in:['TRAVEL_SHOP','SOUVENIR_SHOP']},state:{not:'Archived'},publishedRevisionId:{not:null},...(first?{publishedRevision:{is:{definition:{path:['categoryId'],equals:first.categoryId}}}}:{})},include:{publishedRevision:true},orderBy:[{publishedAt:'desc'},{id:'asc'}],take:24})).flatMap(row=>{const p=projectPublishedProduct(row);return p&&(!first||p.categoryId===first.categoryId)&&!(process.env.NODE_ENV==='production'&&p.seedOnly)?[p]:[];}).slice(0,24);
  const [stock,summaries,editorial]=await Promise.all([availabilities(this.client,ids),new ProductRatingRepository(this.client).summaries(ids),new EditorialRepository(this.client,{eliUserId:this.eliUserId}).publicProducts(ids)]);
  return {status:ids.length>=2?'ready':'selecting',candidates,items:ordered.map(product=>({product,availability:stock.get(product.id)!,rating:summaries.status==='ready'?(summaries.byProductId[product.id]??{sum:'0',count:0,average:null}):null,editorial:editorial.get(product.id)??{status:'unavailable'}}))};
 }
}
