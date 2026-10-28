import {afterEach,expect,test,vi} from 'vitest';
afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});
test('independent test runs cannot reuse a stale route build or escape the private build root',async()=>{vi.stubEnv('TRAVELI_BUILD_TARGET','e2e');vi.stubEnv('TRAVELI_E2E_RUN_ID','ranking-c-123');vi.resetModules();const config=(await import('../../../next.config')).default;expect(config.distDir).toBe('.local/e2e/ranking-c-123/build');expect(config.typescript?.tsconfigPath).toBe('.local/e2e/ranking-c-123/tsconfig.json');vi.stubEnv('TRAVELI_E2E_RUN_ID','../preview');vi.resetModules();await expect(import('../../../next.config')).rejects.toThrow('INVALID_E2E_RUN_ID');});
test('browser-test output is separate from live preview and production staging',async()=>{
 vi.stubEnv('TRAVELI_BUILD_TARGET','e2e');vi.resetModules();expect((await import('../../../next.config')).default.distDir).toBe('.local/e2e/build');
 vi.stubEnv('TRAVELI_BUILD_TARGET','staging');vi.resetModules();expect((await import('../../../next.config')).default.distDir).toBe('.local/staging/build');
 vi.stubEnv('TRAVELI_BUILD_TARGET',undefined);vi.resetModules();expect((await import('../../../next.config')).default.distDir).toBeUndefined();
});
