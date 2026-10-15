import {afterEach,expect,test,vi} from 'vitest';
import {LocalRefundProvider} from './local-refund';
const instruction={refundId:'refund-1',orderId:'order-1',amountMinor:'120',currency:'IRR',providerReference:'local:order-1'};
afterEach(()=>vi.unstubAllEnvs());
test('local refund result is deterministic, signed, exact and rejects altered results',async()=>{
 vi.stubEnv('NODE_ENV','test');vi.stubEnv('PAYMENT_PROVIDER','local');
 const provider=new LocalRefundProvider('refund-test-secret-with-at-least-32-characters');
 const first=await provider.execute(instruction);expect(await provider.execute(instruction)).toEqual(first);
 expect(provider.verify(first.body,first.signature)).toMatchObject({...instruction,eventId:'local-refund:refund-1',outcome:'succeeded'});
 expect(()=>provider.verify(first.body.replace('120','121'),first.signature)).toThrow('FORBIDDEN');
 expect(()=>provider.verify(first.body,'bad')).toThrow('FORBIDDEN');
 await expect(provider.execute({...instruction,amountMinor:'-1'})).rejects.toThrow();
});
test('local refund execution is disabled in production and with external payment configuration',async()=>{
 const provider=new LocalRefundProvider('refund-test-secret-with-at-least-32-characters');
 vi.stubEnv('NODE_ENV','production');await expect(provider.execute(instruction)).rejects.toThrow('LOCAL_REFUND_DISABLED');
 vi.stubEnv('NODE_ENV','test');vi.stubEnv('PAYMENT_PROVIDER','external');await expect(provider.execute(instruction)).rejects.toThrow('LOCAL_REFUND_DISABLED');
});
