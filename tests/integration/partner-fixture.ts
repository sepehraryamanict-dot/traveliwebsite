import {db} from '../../src/lib/db';
import {PartnerService} from '../../src/modules/partners/application/service';
export const partnerGoodsInput={kind:'GOODS',businessName:'کارگاه خصوصی',contactName:'نام خصوصی',contact:'private@example.test',country:'ایران',province:'یزد',city:'یزد',description:'تولید سفال',links:[],agreementVersion:'partners-v1',contactPreference:'EMAIL',requestAssessment:true,channels:['SOUVENIR_SHOP'],goods:{title:'سفال',sku:'PRIVATE-TEST',specifications:'دست‌ساز',priceMinor:'10000',currency:'IRR',declaredStock:2,preparationDays:3,shippingTerms:'پست',returnTerms:'نیازمند بررسی'}};
export async function partnerFixture(input:unknown=partnerGoodsInput,identities:{ownerUserId?:string;eliUserId?:string}={}){
 const user=async(role?:string)=>{const id=crypto.randomUUID();await db.user.create({data:{id,name:'Test partner',email:id+'@example.test',...(role?{roles:{create:{role}}}:{})}});return {userId:id};};
 const owner=identities.ownerUserId?{userId:identities.ownerUserId}:await user(),other=await user(),admin=await user('Admin'),eli=identities.eliUserId?{userId:identities.eliUserId}:await user();
 const service=new PartnerService(db,{eliUserId:eli.userId});
 const application=await service.saveApplication(owner,null,0,input,crypto.randomUUID());
 return {owner,other,admin,eli,service,application};
}
