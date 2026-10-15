import {afterEach,expect,test,vi} from 'vitest';
vi.mock('../../../lib/db',()=>({db:{}}));
import {photoCheckout,photoOrderReader,photoPayment,photoRefund,originalStorage} from './photo-runtime';
afterEach(()=>vi.unstubAllEnvs());
test('production photo readers remain available while local payment, refund and originals fail closed',()=>{
 vi.stubEnv('NODE_ENV','production');vi.stubEnv('PAYMENT_PROVIDER','local');
 expect(typeof photoOrderReader.read).toBe('function');
 for(const factory of [photoCheckout,photoPayment,photoRefund])expect(()=>factory()).toThrow('LOCAL_PAYMENT_DISABLED');
 expect(()=>originalStorage()).toThrow('ORIGINAL_STORAGE_UNAVAILABLE');
});
test('external selection never silently falls back to the local photo payment adapter',()=>{
 vi.stubEnv('NODE_ENV','test');vi.stubEnv('PAYMENT_PROVIDER','external');expect(()=>photoCheckout()).toThrow('LOCAL_PAYMENT_DISABLED');expect(()=>photoPayment()).toThrow('LOCAL_PAYMENT_DISABLED');
});
test('explicit test-local selection uses shared signed providers and distinct private original samples',()=>{
 vi.stubEnv('NODE_ENV','test');vi.stubEnv('PAYMENT_PROVIDER','local');vi.stubEnv('AUTH_SECRET','photo-runtime-test-secret-at-least-32-characters');
 expect(photoPayment().name).toBe('local');expect(photoRefund().name).toBe('local');expect(originalStorage().candidates()[0].key).toMatch(/^licensed\//);
});
