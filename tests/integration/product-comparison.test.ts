import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {editorialFixture} from './editorial-fixture';
import {ComparisonReader} from '../../src/modules/products/application/comparison';
import type {Prisma} from '@prisma/client';
afterAll(()=>db.$disconnect());
test('comparison uses published exact-category products, real purchase eligibility and no invented ratings',async()=>{
 const f=await editorialFixture(db),reader=new ComparisonReader(db);
 const ids=f.products.map(p=>p.id),view=await reader.read(ids);
 expect(view.status).toBe('ready');expect(view.items).toHaveLength(4);
 expect(view.items[0].rating).toMatchObject({count:0,average:null});expect(view.items[0].availability.canAdd).toBe(false);
 expect((await reader.read([ids[0]])).status).toBe('selecting');
 expect((await reader.read([])).candidates.length).toBeLessThanOrEqual(24);
 await expect(reader.read([ids[0],ids[0]])).rejects.toThrow();
 await expect(reader.read([...ids,ids[0]])).rejects.toThrow();
 expect((await reader.read([ids[0],'missing'])).status).toBe('invalid');
 await f.service.move(f.actor,f.products[0].id,f.products[0].version,'Archived');
 expect((await reader.read(ids.slice(0,2))).status).toBe('invalid');
});
test('candidate limit is applied after the published category filter, not to unrelated newer products',async()=>{
 const f=await editorialFixture(db),other=await editorialFixture(db),key=crypto.randomUUID();
 const base=await db.product.findUniqueOrThrow({where:{id:other.products[0].id},include:{publishedRevision:true}}),{publishedRevision,...fields}=base;
 for(let n=0;n<101;n++){
  const id=key+'-'+n,slug='noise-'+id;
  await db.product.create({data:{...fields,specifications:fields.specifications as Prisma.InputJsonValue,id,sku:slug,slug,state:'Draft',version:1,publishedSlug:null,publishedAt:null,publishedRevisionId:null}});
  const revision=await db.productRevision.create({data:{productId:id,authorId:f.admin.id,state:'Published',version:1,definition:{...(publishedRevision!.definition as object),sku:slug,slug}}});
  await db.product.update({where:{id},data:{state:'Published',publishedRevisionId:revision.id,publishedSlug:slug,publishedAt:new Date('2099-01-01')}});
 }
 const data=await new ComparisonReader(db).read([f.products[0].id]);
 expect(data.candidates.map(p=>p.id)).toEqual(expect.arrayContaining(f.products.map(p=>p.id)));
 expect(data.candidates.every(p=>p.categoryId===f.category.id)).toBe(true);
});
