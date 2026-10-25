import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import type {ListingTarget} from './publication';
import {applicationPage,partnerId} from '../domain/validation';
import {publicPartnerProfile,partnerChannelInput} from '../domain/publication';
type LiveRow={listingId:string;listingRevisionId:string;partnerId:string;profileRevisionId:string;kind:ListingTarget['kind'];productId:string|null;contentId:string|null;accommodationId:string|null;productRevisionId:string|null;contentRevisionId:string|null;accommodationRevisionId:string|null;publicSnapshot:unknown};
const card=z.object({title:z.string(),href:z.string().regex(/^\/fa\/[a-z0-9/%_-]+$/)}).strict();
const target=(r:LiveRow):ListingTarget=>({kind:r.kind,id:(r.productId??r.contentId??r.accommodationId)!,revisionId:(r.productRevisionId??r.contentRevisionId??r.accommodationRevisionId)!});
export class PublishedPartners {
 constructor(private client:PrismaClient,private clock:()=>Date=()=>new Date()){}
 private async available(){const [r]=await this.client.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"PartnerLiveSupply"') IS NOT NULL AS ready`;return r.ready;}
 async readPartnerPublic(slug:string){
  if(!/^[a-z0-9-]{1,150}$/.test(slug)||!await this.available())return null;
  const row=await this.client.partnerProfile.findFirst({where:{slug,state:'PUBLISHED',publishedRevisionId:{not:null},owner:{deletedAt:null}},select:{id:true,slug:true,publishedRevision:{select:{id:true,definition:true}}}});
  if(!row?.publishedRevision)return null;const p=publicPartnerProfile.safeParse(row.publishedRevision.definition);if(!p.success)return null;
  return {id:row.id,slug:row.slug!,revisionId:row.publishedRevision.id,...p.data};
 }
 async readPartnerListings(slug:string,channel:string,query:unknown={}){
  const {page,limit}=applicationPage.parse(query),parsed=partnerChannelInput.safeParse(channel);
  if(!parsed.success||!await this.readPartnerPublic(slug))return {items:[],total:0,page,limit};const now=this.clock();
  const where=Prisma.sql`p.slug=${slug} AND v.channel=${parsed.data} AND (v."expiresAt" IS NULL OR v."expiresAt">${now})`;
  return this.client.$transaction(async tx=>{
   const [count]=await tx.$queryRaw<{total:number}[]>(Prisma.sql`SELECT count(*)::int AS total FROM "PartnerLiveSupply" v JOIN "PartnerProfile" p ON p.id=v."partnerId" WHERE ${where}`);
   const rows=await tx.$queryRaw<LiveRow[]>(Prisma.sql`SELECT v.* FROM "PartnerLiveSupply" v JOIN "PartnerProfile" p ON p.id=v."partnerId" WHERE ${where} ORDER BY v."publishedAt" DESC,v."listingId" ASC LIMIT ${limit} OFFSET ${(page-1)*limit}`);
   const items=rows.flatMap(r=>{const c=card.safeParse(r.publicSnapshot);return c.success?[{...c.data,listingId:r.listingId,listingRevisionId:r.listingRevisionId,target:target(r)}]:[];});
   return {items,total:count.total,page,limit};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
 async readApprovedSupply(id:string,revisionId:string){
  partnerId.parse(id);partnerId.parse(revisionId);if(!await this.available())return null;const now=this.clock();
  const [r]=await this.client.$queryRaw<LiveRow[]>`SELECT * FROM "PartnerLiveSupply" WHERE "productId"=${id} AND "productRevisionId"=${revisionId} AND ("expiresAt" IS NULL OR "expiresAt">${now})`;
  if(!r)return null;
  return {listingId:r.listingId,listingRevisionId:r.listingRevisionId,partnerId:r.partnerId,partnerProfileRevisionId:r.profileRevisionId,target:target(r),purchaseEnabled:false as const,blocker:'PROTECTION_WORKFLOW_NOT_READY' as const};
 }
 async canSellPartnerListing(id:string,revisionId:string):Promise<boolean>{const supply=await this.readApprovedSupply(id,revisionId);return !!supply&&supply.purchaseEnabled;}
}
