import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
afterAll(()=>db.$disconnect());
test('deployed retail schema exposes its tables and seeded published snapshots remain readable',async()=>{
 const tables=await db.$queryRaw<{name:string}[]>`SELECT table_name AS name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('OriginProvince','OriginCity','ProductRating','ProductRatingThrottle')`;
 expect(tables).toHaveLength(4);
 const old=await db.product.findFirstOrThrow({where:{publishedRevisionId:{not:null}},include:{publishedRevision:true}});
 expect(old.publishedRevision?.definition).toHaveProperty('title');
 // Other integration files may create ratings concurrently; a global zero count
 // is neither a migration invariant nor evidence that legacy data was preserved.
});
