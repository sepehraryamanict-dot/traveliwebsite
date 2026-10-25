import {beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({user:vi.fn(),factory:vi.fn(),read:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:mocks.user}));
vi.mock('../infrastructure/runtime',()=>({partnerEvidence:mocks.factory}));
import {GET,HEAD} from '../../../app/api/partners/evidence/[id]/route';
const context=()=>({params:Promise.resolve({id:'file-1'})});
const request=(site='same-origin')=>new Request('http://localhost:3000/api/partners/evidence/file-1',{headers:{'sec-fetch-site':site}});
beforeEach(()=>{vi.resetAllMocks();mocks.user.mockResolvedValue({id:'authenticated-owner'});mocks.factory.mockReturnValue({read:mocks.read});mocks.read.mockResolvedValue({body:new TextEncoder().encode('%PDF-1.7\nPRIVATE'),mime:'application/pdf',filename:'evidence-file-1.pdf'});});
it('delivers only the authenticated owner context and a private attachment response',async()=>{
 const r=await GET(request(),context());expect(r.status).toBe(200);expect(await r.text()).toBe('%PDF-1.7\nPRIVATE');
 expect(mocks.read).toHaveBeenCalledWith({userId:'authenticated-owner'},'file-1');
 expect(r.headers.get('cache-control')).toBe('private, no-store');expect(r.headers.get('content-disposition')).toContain('attachment;');expect(r.headers.get('x-content-type-options')).toBe('nosniff');
});
it('rejects cross-site, guests, guessed documents and unconfigured storage without private error data',async()=>{
 expect(HEAD().status).toBe(405);expect((await GET(request('cross-site'),context())).status).toBe(403);expect(mocks.read).not.toHaveBeenCalled();
 mocks.user.mockRejectedValue(new Error('AUTH_REQUIRED'));expect((await GET(request(),context())).status).toBe(401);
 mocks.user.mockResolvedValue({id:'authenticated-owner'});mocks.read.mockRejectedValue(new Error('NOT_FOUND'));expect((await GET(request(),context())).status).toBe(404);
 mocks.read.mockRejectedValue(new Error('PRIVATE_STORAGE_UNAVAILABLE'));expect((await GET(request(),context())).status).toBe(503);
 mocks.read.mockRejectedValue(new Error('STORAGE private/path/secret.pdf'));const failure=await GET(request(),context());expect(failure.status).toBe(500);expect(await failure.text()).not.toContain('private/path');expect(failure.headers.get('cache-control')).toContain('no-store');
});
