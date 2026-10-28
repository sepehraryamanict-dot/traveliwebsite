import {afterEach,expect,test,vi} from 'vitest';
afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});
test('browser-test output is separate from live preview and production staging',async()=>{
 vi.stubEnv('TRAVELI_BUILD_TARGET','e2e');vi.resetModules();expect((await import('../../../next.config')).default.distDir).toBe('.local/e2e/build');
 vi.stubEnv('TRAVELI_BUILD_TARGET','staging');vi.resetModules();expect((await import('../../../next.config')).default.distDir).toBe('.local/staging/build');
 vi.stubEnv('TRAVELI_BUILD_TARGET',undefined);vi.resetModules();expect((await import('../../../next.config')).default.distDir).toBeUndefined();
});
