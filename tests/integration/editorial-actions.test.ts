import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {editorialFixture} from './editorial-fixture';
const guard=vi.hoisted(()=>({id:''}));
vi.mock('../../src/lib/auth/guards',()=>({requireUser:async()=>{if(!guard.id)throw new Error('AUTH_REQUIRED');return {id:guard.id};}}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('server-only',()=>({}));
import {editorialAction} from '../../src/app/fa/admin/editorial/actions';
afterAll(()=>db.$disconnect());
test('editorial actions use server session, reject forged fields and never give managers Eli approval',async()=>{
 const f=await editorialFixture(db),data=new FormData();data.set('definition',JSON.stringify(f.profile));
 guard.id='';expect(await editorialAction({operation:'save-profile',id:null,version:0},{status:'idle'},data)).toMatchObject({status:'error',code:'AUTH_REQUIRED'});
 guard.id=f.admin.id;data.set('actorId',f.eli.id);expect(await editorialAction({operation:'save-profile',id:null,version:0},{status:'idle'},data)).toMatchObject({status:'error',code:'VALIDATION'});data.delete('actorId');
 const result=await editorialAction({operation:'save-profile',id:null,version:0},{status:'idle'},data);expect(result.status).toBe('success');
 expect(await editorialAction({operation:'save-profile',id:result.id!,version:0},{status:'idle'},data)).toMatchObject({code:'CONFLICT'});
 data.set('definition','{broken');expect(await editorialAction({operation:'save-profile',id:null,version:0},{status:'idle'},data)).toMatchObject({code:'VALIDATION'});
});
