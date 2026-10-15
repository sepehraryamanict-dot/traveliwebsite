import {expect,test,vi} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('react',async original=>({...await original<typeof import('react')>(),useActionState:()=>[{status:'error',code:'CONFLICT',submittedVersion:0,values:{reason:'Retain this operational reason'}},()=>{},false]}));
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock('../../app/fa/admin/orders/actions',()=>({movePhysicalOrder:vi.fn(),requestPhysicalRefund:vi.fn(),reviewPhysicalRefund:vi.fn(),executePhysicalRefund:vi.fn()}));
import {OperationForm} from './operations-form';
test('a conflict offers an in-place refresh without discarding the entered reason',()=>{
 const html=renderToStaticMarkup(createElement(OperationForm,{id:'id',kind:'move',version:0,next:'PROCESSING',label:'Continue'}));expect(html).toContain('Retain this operational reason');expect(html).toContain('تازه‌سازی وضعیت');
});
test('a refreshed server version replaces stale guidance while retaining the draft',()=>{
 const html=renderToStaticMarkup(createElement(OperationForm,{id:'id',kind:'move',version:1,next:'PACKED',label:'Continue'}));expect(html).toContain('Retain this operational reason');expect(html).toContain('وضعیت تازه شد');expect(html).not.toContain('وضعیت تغییر کرده است');
});
