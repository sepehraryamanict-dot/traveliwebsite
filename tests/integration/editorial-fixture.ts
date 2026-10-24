import type {PrismaClient} from '@prisma/client';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
export async function editorialFixture(db:PrismaClient){
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}}),key=crypto.randomUUID();
 const eli=await db.user.create({data:{id:'eli-'+key,name:'Eli fixture only',email:'eli-'+key+'@example.test'}});
 const superAdmin=await db.user.create({data:{id:'sa-'+key,name:'Admin fixture',email:'sa-'+key+'@example.test',roles:{create:{role:'Super Admin'}}}});
 const category=await db.productCategory.create({data:{id:key,storefront:'TRAVEL_SHOP',slug:key,name:'معیار آزمون'}}),service=new ProductManagementService(new PrismaProductRepository(db),'IRR'),actor={id:admin.id,roles:['Admin']};
 const products=[];
 for(let i=0;i<4;i++){let p=await service.create(actor,{storefront:'TRAVEL_SHOP',sku:key+'-'+i,slug:key+'-'+i,categoryId:category.id,title:'کالای آزمون '+i,body:'Fixture only',specifications:[{key:'جنس',value:i%2?'فلز':'پارچه'}],priceMinor:'100',currency:'IRR'});for(const next of ['Internal Review','Approved','Published'] as const)p=await service.move(actor,p.id,p.version,next);products.push(p);}
 const profile={categoryId:category.id,title:'پروفایل آزمون',coverageThreshold:80,criteria:[{id:'quality',label:'کیفیت',weight:80,active:true,mandatory:true,critical:true},{id:'carry',label:'حمل',weight:20,active:true,mandatory:false,critical:false}]};
 const evaluation=(profileRevisionId:string)=>({profileRevisionId,targetUse:'کمپینگ',summary:'نظر واقعی در داده آزمون',reviewedDate:'2026-10-24',privateEvidence:'PRIVATE_EVALUATION_EVIDENCE',scores:[{criterionId:'quality',score:4.5,notApplicable:false,criticalResult:'PASS'},{criterionId:'carry',score:null,notApplicable:false}]});
 return {admin,eli,superAdmin,category,products,profile,evaluation,service,actor};
}
