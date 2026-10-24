import {expect,test,vi} from 'vitest';
const dependencies=vi.hoisted(()=>({auth:vi.fn(),province:vi.fn(),city:vi.fn()}));
vi.mock('../../../../lib/db',()=>({db:{}}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:dependencies.auth}));
vi.mock('../../../../modules/products/infrastructure/geography',()=>({OriginRegistryService:class {saveProvince=dependencies.province;saveCity=dependencies.city;}}));
vi.mock('next/cache',()=>({revalidatePath:()=>{}}));
import {saveOrigin} from './actions';
test('origin writes require a trusted admin and preserve submitted names on refusal',async()=>{
 dependencies.auth.mockRejectedValueOnce(new Error('FORBIDDEN'));
 const data=new FormData();data.set('name','keep');expect(await saveOrigin({status:'idle'},data)).toMatchObject({status:'error',code:'FORBIDDEN',values:{name:'keep'}});
});
test('origin action passes only the authenticated identity and validated form fields to the service',async()=>{
 dependencies.auth.mockResolvedValueOnce({id:'real-admin'});dependencies.city.mockResolvedValueOnce({id:'city'});
 const data=new FormData();for(const [key,value] of Object.entries({kind:'city',id:'city',provinceId:'province',name:'City',sourceReference:'owner registry',expectedVersion:'2',actorId:'forged'}))data.set(key,value);
 expect(await saveOrigin({status:'idle'},data)).toEqual({status:'saved'});
 expect(dependencies.city).toHaveBeenCalledWith({id:'real-admin'},{id:'city',provinceId:'province',name:'City',sourceReference:'owner registry',expectedVersion:2});
});
test('unknown kinds never write and infrastructure failures do not expose internals',async()=>{
 dependencies.auth.mockResolvedValue({id:'real-admin'});
 const data=new FormData();data.set('kind','forged');
 expect(await saveOrigin({status:'idle'},data)).toMatchObject({status:'error',code:'VALIDATION'});
 data.set('kind','province');dependencies.province.mockRejectedValueOnce(new Error('secret SQL detail'));
 expect(await saveOrigin({status:'idle'},data)).toMatchObject({status:'error',code:'FAILED'});
});
