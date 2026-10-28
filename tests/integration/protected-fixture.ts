import {db} from '../../src/lib/db';
import {partnerFixture,partnerGoodsInput} from './partner-fixture';
import {PartnerPublication} from '../../src/modules/partners/infrastructure/publication';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {createHmac,timingSafeEqual} from 'node:crypto';
export const key=()=>crypto.randomUUID();
// Explicit simulation policy, never a commercial default or a production seed.
export const testProtectionPolicy={currency:'IRR',feeBasisPoints:1000,taxBasisPoints:1000,shippingMinor:'7',discountMinor:'1',reserveBasisPoints:500,acceptanceMs:3600000,shipMs:86400000,objectionMs:3600000,returnWindowMs:86400000,reservationMs:900000,reserveReleaseMs:86400000,riskReleaseMs:86400000,returnWindowAnchor:'UNIT_DELIVERY',rounding:'LARGEST_REMAINDER',chargeAllocation:'PRO_RATA_SUBTOTAL',feeBase:'MERCHANDISE',taxBase:'SUBTOTAL',taxBeneficiary:'PARTNER',shippingBeneficiary:'PARTNER',discountBearer:'PARTNER',reserveBase:'MERCHANDISE',earlyPayout:false,refundTreatment:'FULL_ALLOCATED_UNIT_GROSS',recoverySource:'TEST_ONLY funded simulator'};
export const testAddress={recipient:'خریدار آزمایشی',phone:'09120000000',city:'تهران',address:'نشانی خصوصی فقط برای آزمون',postalCode:'1234567890'};
export async function protectedSupplier(price='100',identities:{ownerUserId?:string;eliUserId?:string}={}){
 const f=await partnerFixture({...partnerGoodsInput,channels:['TRAVEL_SHOP']},identities);let a=f.application;
 a=await f.service.submitApplication(f.owner,a.id,a.version,key());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',key());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',key());a=await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','مصوب',key());
 const profile=await db.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},include:{revisions:{orderBy:{version:'desc'},take:1}}}),publication=new PartnerPublication(db,{eliUserId:f.eli.userId});
 await publication.publishProfile(f.admin,profile.id,profile.revisions[0].id,profile.version,key());
 const slug='protected-'+key(),category=await db.productCategory.create({data:{id:slug,slug,name:'تجهیزات آزمون',storefront:'TRAVEL_SHOP'}}),actor={id:f.admin.userId,roles:['Admin']},products=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let product=await products.create(actor,{sku:slug,slug,storefront:'TRAVEL_SHOP',categoryId:category.id,title:'کالای آزمون',body:'بدون فروش واقعی',specifications:[],priceMinor:price,currency:'IRR'});
 for(const next of ['Internal Review','Approved'] as const)product=await products.move(actor,product.id,product.version,next);
 const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:product.id,version:product.version}}});
 const prepared=await publication.prepareListing(f.admin,profile.id,{kind:'PRODUCT',id:product.id,revisionId:revision.id},0,key()),approved=await publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'مصوب',key());
 const listing=await publication.publishApprovedListing(f.admin,approved.id,approved.version,key());
 await new PrismaCommerceRepository(db).adjustStock(f.admin.userId,product.id,0,3,'موجودی صرفاً آزمایشی');
 return {...f,profile,publication,listing,product,products,actor};
}
export async function protectedBuyerPolicy(definition:unknown=testProtectionPolicy){
 const id=key();await db.user.create({data:{id,name:'TEST_ONLY buyer',email:id+'@example.test'}});
 const policyId=key();await db.$executeRaw`INSERT INTO "ProtectionPolicyRevision" (id,scope,state,definition,"createdById") VALUES (${policyId},'TEST_ONLY','ACTIVE',${JSON.stringify(definition)}::jsonb,${id})`;
 return {userId:id,policyId};
}
export async function extraProtectedProduct(s:Awaited<ReturnType<typeof protectedSupplier>>){
 const slug='protected-extra-'+key();let p=await s.products.create(s.actor,{sku:slug,slug,storefront:'TRAVEL_SHOP',categoryId:s.product.categoryId,title:'قلم دوم همان همکار',body:'TEST_ONLY',specifications:[],priceMinor:'100',currency:'IRR'});
 for(const next of ['Internal Review','Approved'] as const)p=await s.products.move(s.actor,p.id,p.version,next);
 const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}}),prepared=await s.publication.prepareListing(s.admin,s.profile.id,{kind:'PRODUCT',id:p.id,revisionId:revision.id},0,key()),approved=await s.publication.approveListingByEli(s.eli,prepared.id,prepared.currentRevisionId,prepared.version,'مصوب آزمون',key());
 await s.publication.publishApprovedListing(s.admin,approved.id,approved.version,key());await new PrismaCommerceRepository(db).adjustStock(s.admin.userId,p.id,0,3,'موجودی آزمون');return p;
}
export const testCarrier={name:'test-carrier',scope:'TEST_ONLY' as const,verify(raw:string,signature:string):unknown{
 const want=createHmac('sha256','TEST_ONLY carrier secret').update(raw).digest('hex');if(!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(Buffer.from(want),Buffer.from(signature)))throw new Error('FORBIDDEN');return JSON.parse(raw);
}};
export function signedTestCarrier(input:unknown){const raw=JSON.stringify(input);return {raw,signature:createHmac('sha256','TEST_ONLY carrier secret').update(raw).digest('hex')};}
