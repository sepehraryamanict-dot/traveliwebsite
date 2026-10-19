import {beforeEach,expect,test,vi} from 'vitest';
const fixture=vi.hoisted(()=>({role:vi.fn(),create:vi.fn(),edit:vi.fn(),move:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:fixture.role}));
vi.mock('../../../../modules/collections/infrastructure',()=>({collectionService:fixture}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw new Error('REDIRECT:'+path);}}));
import {createCollection,editCollection,moveCollection} from './actions';
const idle={status:'idle'} as const;
beforeEach(()=>{vi.resetAllMocks();fixture.role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});});
test('returns forbidden feedback for every unauthorised write and preserves entered text',async()=>{
 fixture.role.mockRejectedValue(new Error('FORBIDDEN'));const data=new FormData();data.set('title','keep me');
 for(const operation of [()=>createCollection(idle,data),()=>editCollection('a',1,idle,data),()=>moveCollection('a',1,'Published',idle,data)])expect(await operation()).toMatchObject({status:'error',code:'FORBIDDEN',values:{title:'keep me'}});
});
test('create redirects after persistence and does not swallow redirect errors',async()=>{
 fixture.create.mockResolvedValue({id:'saved'});await expect(createCollection(idle,new FormData())).rejects.toThrow('REDIRECT:/fa/admin/collections/saved');
});
test('conflict returns recoverable form feedback rather than reporting success',async()=>{
 fixture.edit.mockRejectedValue(new Error('CONFLICT'));expect(await editCollection('a',1,idle,new FormData())).toMatchObject({status:'error',code:'CONFLICT'});
});
