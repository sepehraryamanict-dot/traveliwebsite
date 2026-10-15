import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({payment:vi.fn(),checkout:vi.fn(),settle:vi.fn()}));
vi.mock('../infrastructure/photo-runtime',()=>({photoPayment:mocks.payment,photoCheckout:mocks.checkout}));
import {POST} from '../../../app/api/webhooks/photo-payment/route';
beforeEach(()=>{vi.resetAllMocks();mocks.payment.mockReturnValue('provider');mocks.checkout.mockReturnValue({settle:mocks.settle});mocks.settle.mockResolvedValue({ok:true});});
const probe=(chunks:Uint8Array[],headers:Record<string,string>={})=>{
 const read=vi.fn();for(const value of chunks)read.mockResolvedValueOnce({done:false,value});read.mockResolvedValue({done:true});
 const cancel=vi.fn(),releaseLock=vi.fn(),getReader=vi.fn(()=>({read,cancel,releaseLock})),text=vi.fn(async()=>new TextDecoder().decode(Buffer.concat(chunks)));
 return {request:{headers:new Headers(headers),body:{getReader},text} as unknown as Request,read,cancel,releaseLock,getReader,text};
};
test('disabled photo provider refuses before reading any body',async()=>{
 mocks.payment.mockImplementation(()=>{throw new Error('LOCAL_PAYMENT_DISABLED');});const p=probe([new Uint8Array(20000)]);
 expect((await POST(p.request)).status).toBe(503);expect(p.text).not.toHaveBeenCalled();expect(p.getReader).not.toHaveBeenCalled();expect(mocks.settle).not.toHaveBeenCalled();
});
test('photo callback rejects oversized declared bytes before opening stream',async()=>{
 const p=probe([] ,{'content-length':'16385'});expect((await POST(p.request)).status).toBe(403);expect(p.getReader).not.toHaveBeenCalled();expect(mocks.settle).not.toHaveBeenCalled();
});
test('photo callback stops and cancels chunked input at the byte bound',async()=>{
 const p=probe([new Uint8Array(16000),new Uint8Array(385),new Uint8Array(100)]);
 expect((await POST(p.request)).status).toBe(403);expect(p.read).toHaveBeenCalledTimes(2);expect(p.cancel).toHaveBeenCalledOnce();expect(p.releaseLock).toHaveBeenCalledOnce();expect(mocks.settle).not.toHaveBeenCalled();
});
test('photo callback preserves signed UTF8 split across chunks',async()=>{
 const raw='{"description":"عکس سفر"}',bytes=new TextEncoder().encode(raw),p=probe([bytes.slice(0,17),bytes.slice(17)],{'x-signature':'signed'});
 expect((await POST(p.request)).status).toBe(200);expect(mocks.settle).toHaveBeenCalledWith('provider',raw,'signed');expect(p.text).not.toHaveBeenCalled();expect(p.releaseLock).toHaveBeenCalledOnce();
});
test('photo callback rejects malformed UTF8 instead of replacing signed bytes',async()=>{
 const p=probe([new Uint8Array([0xc3,0x28])]);expect((await POST(p.request)).status).toBe(403);expect(mocks.settle).not.toHaveBeenCalled();
});
