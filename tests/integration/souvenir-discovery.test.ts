import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {OriginRegistryService} from '../../src/modules/products/infrastructure/geography';
afterAll(()=>db.$disconnect());
test('registry permits audited stable identities but rejects forged roles and city reassignment',async()=>{
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});const service=new OriginRegistryService(db);const actor={id:admin.id};const id='qa-'+crypto.randomUUID();
 const province={id,name:'استان آزمایشی',sourceReference:'QA fixture, not national data'};await service.saveProvince(actor,province);
 await service.saveProvince(actor,province);expect(await db.auditEvent.count({where:{resourceId:id,action:'origin.province.saved'}})).toBe(1);
 await service.saveCity(actor,{...province,id:id+'-city',provinceId:id});
 await service.saveProvince(actor,{...province,id:id+'-other'});
 await expect(service.saveCity(actor,{...province,id:id+'-city',provinceId:id+'-other'})).rejects.toThrow('ORIGIN_IDENTITY_CONFLICT');
 const product=await db.product.create({data:{sku:id,slug:id,title:'Origin constraint fixture',body:'QA',storefront:'SOUVENIR_SHOP',categoryId:'souvenir-gifts',createdById:admin.id}});
 const profile={productId:product.id,destinationSlug:'test',destinationName:'test',maker:'test',originStory:'test',productionMethod:'test',kind:'HANDCRAFT',cityId:id+'-city'};
 // The product exists: only the mismatched city/province pair can cause this failure.
 await expect(db.souvenirProfile.create({data:{...profile,provinceId:id+'-other'}})).rejects.toMatchObject({code:'P2003'});
 await expect(db.souvenirProfile.create({data:{...profile,provinceId:id}})).resolves.toMatchObject({productId:product.id,provinceId:id,cityId:id+'-city'});
 const user=await db.user.create({data:{id:id+'-user',email:id+'@example.test',name:'QA'}});
 await expect(service.saveProvince({id:user.id},province)).rejects.toThrow('FORBIDDEN');
 expect((await service.list(actor)).cities.some(c=>c.id===id+'-city')).toBe(true);
});
