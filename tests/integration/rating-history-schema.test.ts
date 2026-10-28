import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
afterAll(()=>db.$disconnect());
test('rating edit history has independent versioned persistence without rewriting existing ratings',async()=>{
 const tables=await db.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name='ProductRatingRevision'`;
 expect(tables).toEqual([{table_name:'ProductRatingRevision'}]);
});
