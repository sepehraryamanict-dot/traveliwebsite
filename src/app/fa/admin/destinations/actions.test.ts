import {expect,test,vi} from 'vitest';
const auth=vi.hoisted(()=>({role:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:auth.role}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
vi.mock('../../../../modules/destinations/infrastructure',()=>({destinationService:{create:()=>{throw Error('WRITE_BEFORE_AUTH');},edit:()=>{throw Error('WRITE_BEFORE_AUTH');},move:()=>{throw Error('WRITE_BEFORE_AUTH');}},geographyService:{save:()=>{throw Error('WRITE_BEFORE_AUTH');},bindLegacy:()=>{throw Error('WRITE_BEFORE_AUTH');}}}));
import {createDestination,editDestination,moveDestination,savePlace,bindOrigin} from './actions';
test('every admin action denies unauthorized requests before any write and preserves form text',async()=>{
 const form=new FormData();form.set('title','متن ذخیره‌نشده');for(const code of ['AUTH_REQUIRED','FORBIDDEN']){auth.role.mockRejectedValue(new Error(code));for(const run of [()=>createDestination({status:'idle'},form),()=>editDestination('id',1,{status:'idle'},form),()=>moveDestination('id',1,'Published',{status:'idle'},form),()=>savePlace({status:'idle'},form),()=>bindOrigin({status:'idle'},form)])expect(await run()).toMatchObject({status:'error',code,values:{title:'متن ذخیره‌نشده'}});}
});
