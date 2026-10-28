import {z} from 'zod';
import type {Prisma,PrismaClient} from '@prisma/client';
import {readPublishedNarrativesUncached} from '../../narrative/infrastructure/published';
import {storefrontPaths} from '../../products/domain/types';
import {requiresExperienceLink} from '../domain/retail-eligibility';
import {managedProductIds,visibleSupplyIds} from '../../partners/infrastructure/visibility';
import {protectedCheckoutConfig} from './protected-checkout-config';
const snapshot=z.object({title:z.string().trim().min(1).max(180),sku:z.string().min(1).max(80),slug:z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),currency:z.string().regex(/^[A-Z]{3}$/),storefront:z.enum(['JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP']),priceMinor:z.string().max(19).regex(/^[1-9]\d*$/).refine(v=>v.length<=19&&/^[1-9]\d*$/.test(v)&&BigInt(v)<=9223372036854775807n).optional(),seedOnly:z.boolean().optional()});
export type ApprovedCartProduct={productId:string;publishedRevisionId:string;title:string;sku:string;href:string;currency:string;unitPriceMinor?:string};
export type Availability={productId:string;product:ApprovedCartProduct|null;canAdd:boolean;maxQuantity:number};
export async function availabilities(client:PrismaClient|Prisma.TransactionClient,ids:string[],currency=process.env.SETTLEMENT_CURRENCY??'IRR',options:{allowManaged?:false}={}):Promise<Map<string,Availability>>{
 if(!ids.length)return new Map();const rows=await client.product.findMany({where:{id:{in:ids}},select:{id:true,sku:true,storefront:true,publishedSlug:true,publishedAt:true,publishedRevisionId:true,publishedRevision:{select:{definition:true,state:true}},stock:{select:{onHand:true,reserved:true,committed:true}}}});
 const visible=await visibleSupplyIds(client,'PRODUCT',ids),managed=await managedProductIds(client,ids);
 const configured=managed.size&&options.allowManaged!==false?await protectedCheckoutConfig(client):null;
 const narratives=rows.some(row=>requiresExperienceLink(row.storefront))?await readPublishedNarrativesUncached('EXPERIENCE',client):[];
 const linked=new Set(narratives.flatMap(row=>row.links.filter(link=>link.kind==='product').map(link=>link.id)));const result=new Map<string,Availability>(ids.map(productId=>[productId,{productId,product:null,canAdd:false,maxQuantity:0}]));
 for(const row of rows){const parsed=snapshot.safeParse(row.publishedRevision?.definition);if(!visible.has(row.id)||!parsed.success||!row.publishedAt||!row.publishedRevisionId||!row.publishedSlug||row.publishedRevision?.state!=='Published'||parsed.data.storefront!==row.storefront||parsed.data.slug!==row.publishedSlug||parsed.data.sku!==row.sku)continue;const approved=parsed.data;const available=row.stock?Math.max(0,row.stock.onHand-row.stock.reserved-row.stock.committed):0;const canAdd=!!approved.priceMinor&&approved.currency===currency&&(!requiresExperienceLink(row.storefront)||linked.has(row.id))&&available>0&&(!managed.has(row.id)||!!configured&&configured.policy.currency===currency)&&process.env.NODE_ENV!=='production';
  result.set(row.id,{productId:row.id,product:{productId:row.id,publishedRevisionId:row.publishedRevisionId,title:approved.title,sku:approved.sku,href:`${storefrontPaths[row.storefront]}/${row.publishedSlug}`,currency:approved.currency,...(approved.priceMinor?{unitPriceMinor:approved.priceMinor}:{})},canAdd,maxQuantity:canAdd?Math.min(99,available):0});
 }return result;
}
