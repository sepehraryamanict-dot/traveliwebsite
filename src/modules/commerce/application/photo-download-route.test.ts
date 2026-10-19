import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({user:vi.fn(),factory:vi.fn(),read:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:mocks.user}));
vi.mock('../infrastructure/photo-runtime',()=>({photoDownloads:mocks.factory}));
import {GET,HEAD} from '../../../app/api/photos/licenses/[id]/download/route';
const context=()=>({params:Promise.resolve({id:'license-1'})});
const request=(site='same-origin')=>new Request('http://localhost:3000/api/photos/licenses/license-1/download',{headers:{'sec-fetch-site':site}});
beforeEach(()=>{vi.resetAllMocks();mocks.user.mockResolvedValue({id:'verified-owner'});mocks.factory.mockReturnValue({read:mocks.read});mocks.read.mockResolvedValue({body:'LOCAL LICENSE SAMPLE',mimeType:'image/svg+xml',filename:'traveli-license-1.svg'});});
test('HEAD is nonconsuming and cross-site navigation cannot close the refund window',async()=>{
 expect(HEAD().status).toBe(405);expect((await GET(request('cross-site'),context())).status).toBe(403);expect(mocks.factory).not.toHaveBeenCalled();expect(mocks.read).not.toHaveBeenCalled();
});
test('original download uses verified owner and private attachment headers',async()=>{
 const response=await GET(request(),context());expect(response.status).toBe(200);expect(await response.text()).toBe('LOCAL LICENSE SAMPLE');expect(mocks.read).toHaveBeenCalledWith('verified-owner','license-1');
 expect(response.headers.get('content-disposition')).toContain('attachment; filename="traveli-license-1.svg"');expect(response.headers.get('cache-control')).toBe('private, no-store');expect(response.headers.get('x-content-type-options')).toBe('nosniff');expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
});
test('browser prefetch never consumes a purchased delivery',async()=>{
 const probes:Record<string,string>[]=[{'purpose':'prefetch'},{'sec-purpose':'prefetch;prerender'},{'next-router-prefetch':'1'}];
 for(const headers of probes){
  const probe=new Request(request(),{headers:{'sec-fetch-site':'same-origin',...headers}});
  expect((await GET(probe,context())).status).toBe(403);
 }
 expect(mocks.factory).not.toHaveBeenCalled();expect(mocks.read).not.toHaveBeenCalled();
});
test('guest and other-owner requests expose no file and map to controlled responses',async()=>{
 mocks.user.mockRejectedValue(new Error('AUTH_REQUIRED'));expect((await GET(request(),context())).status).toBe(401);expect(mocks.read).not.toHaveBeenCalled();
 mocks.user.mockResolvedValue({id:'verified-owner'});mocks.read.mockRejectedValue(new Error('NOT_FOUND'));expect((await GET(request(),context())).status).toBe(404);
});
test('storage failure returns a sanitized error without original keys',async()=>{
 mocks.read.mockRejectedValue(new Error('STORAGE_OUTAGE licensed/private-secret'));const response=await GET(request(),context());expect(response.status).toBe(500);expect(await response.text()).not.toContain('private-secret');expect(response.headers.get('cache-control')).toContain('no-store');
});
