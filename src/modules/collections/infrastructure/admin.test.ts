import {expect,test,vi} from 'vitest';
const role=vi.hoisted(()=>vi.fn());
vi.mock('../../../lib/auth/guards',()=>({requireRole:role}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw new Error('REDIRECT:'+path);},notFound:()=>{throw new Error('NOT_FOUND');}}));
import {collectionAdminActor} from './admin';
test('redirects anonymous collection managers and hides forbidden preview/editor access',async()=>{
 role.mockRejectedValue(new Error('AUTH_REQUIRED'));await expect(collectionAdminActor()).rejects.toThrow('REDIRECT:/fa/login');
 role.mockRejectedValue(new Error('FORBIDDEN'));await expect(collectionAdminActor()).rejects.toThrow('NOT_FOUND');
 role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});expect(await collectionAdminActor()).toEqual({id:'admin',roles:['Admin']});
});
