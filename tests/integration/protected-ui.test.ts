import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {partnerFixture} from './partner-fixture';
import {FinanceAuthority} from '../../src/modules/settlements/infrastructure/finance-authority';
import {ProtectedCommerceUI,runProtectedCommand} from '../../src/modules/settlements/infrastructure/ui';
afterAll(()=>db.$disconnect());
test('private Finance and Eli queues are separately authorized; empty lists never fabricate balances',async()=>{
 const f=await partnerFixture(),options={eliUserId:f.eli.userId},ui=new ProtectedCommerceUI(db,options);
 expect(await ui.ready()).toBe(true);
 await expect(ui.financeCases(f.admin.userId)).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 await expect(ui.payoutQueue(f.admin.userId)).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 expect((await ui.sellerOrders(f.owner.userId)).items).toEqual([]);
 await new FinanceAuthority(db,options).set(f.eli.userId,f.admin.userId,0,true,'مجوز مالی آزمون پیشخوان',crypto.randomUUID());
 const existingCases=await db.$queryRaw<{id:string}[]>`SELECT id FROM "ProtectedCase" ORDER BY "createdAt" DESC,id LIMIT 30`;
 expect((await ui.financeCases(f.admin.userId)).items.map(c=>c.id)).toEqual(existingCases.map(c=>c.id));
 await expect(ui.payoutQueue(f.admin.userId)).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 const existingPayouts=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerPayout" ORDER BY "createdAt" DESC,id LIMIT 30`;
 expect((await ui.payoutQueue(f.eli.userId)).items.map(p=>p.id)).toEqual(existingPayouts.map(p=>p.id));
});
test('direct command identity is session-owned; browser actor fields cannot grant Finance',async()=>{
 const f=await partnerFixture(),data=new FormData();data.set('intent','finance.grant');data.set('actorId',f.eli.userId);data.set('id',f.other.userId);data.set('version','0');data.set('reason','تلاش جعل شناسه الی');data.set('enabled','true');data.set('requestKey',crypto.randomUUID());
 await expect(runProtectedCommand(db,f.admin.userId,data,{eliUserId:f.eli.userId})).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await expect(new FinanceAuthority(db,{eliUserId:f.eli.userId}).check(f.other.userId)).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
});
test('repeated protected commands have an independent per-user write budget',async()=>{
 const f=await partnerFixture(),data=new FormData();data.set('intent','finance.grant');data.set('id',f.other.userId);data.set('version','0');data.set('reason','تلاش بدون اختیار');data.set('enabled','true');
 for(let n=0;n<20;n++){data.set('requestKey',crypto.randomUUID());await expect(runProtectedCommand(db,f.admin.userId,data,{eliUserId:f.eli.userId})).rejects.toThrow('ELI_APPROVAL_REQUIRED');}
 data.set('requestKey',crypto.randomUUID());await expect(runProtectedCommand(db,f.admin.userId,data,{eliUserId:f.eli.userId})).rejects.toThrow('RATE_LIMITED');
});
