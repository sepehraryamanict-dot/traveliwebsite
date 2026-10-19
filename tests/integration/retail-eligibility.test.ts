import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {availabilities} from '../../src/modules/commerce/infrastructure/eligibility';
afterAll(()=>db.$disconnect());
test('unlinked published retail products use the shared stock/cart gates while Jeweli remains gated',async()=>{
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});const actor={id:admin.id,roles:['Admin']};
 const products=new ProductManagementService(new PrismaProductRepository(db),'IRR');const cart=new PrismaCommerceRepository(db);
 for(const storefront of ['TRAVEL_SHOP','SOUVENIR_SHOP','JEWELI'] as const){
  const id='retail-'+crypto.randomUUID();let p=await products.create(actor,{storefront,sku:id,slug:id,categoryId:storefront==='TRAVEL_SHOP'?'travel-camping':storefront==='JEWELI'?'jeweli-rings':'souvenir-gifts',title:'QA retail',body:'test',specifications:[],priceMinor:'100',currency:'IRR',...(storefront==='SOUVENIR_SHOP'?{souvenir:{destinationSlug:'legacy',destinationName:'مبدأ ثبت‌شده',maker:'QA',originStory:'test',productionMethod:'test',kind:'REGIONAL_GIFT' as const,authenticityStatus:'UNVERIFIED' as const}}:{})});
  for(const next of ['Internal Review','Approved','Published'] as const)p=await products.move(actor,p.id,p.version,next);
  await cart.adjustStock(admin.id,p.id,0,3,'QA retail stock');
  expect((await availabilities(db,[p.id])).get(p.id)?.canAdd).toBe(storefront!=='JEWELI');
  if(storefront!=='JEWELI'){await cart.add(admin.id,p.id,1);expect((await cart.read(admin.id)).items.some(item=>item.productId===p.id)).toBe(true);}
  await cart.adjustStock(admin.id,p.id,1,0,'QA zero stock');expect((await availabilities(db,[p.id])).get(p.id)?.canAdd).toBe(false);
 }
});
