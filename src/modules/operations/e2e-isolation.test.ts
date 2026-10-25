import {afterEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({execute:vi.fn(),stop:vi.fn()}));
vi.mock('node:child_process',()=>({execFileSync:mocks.execute}));
vi.mock('../../../tests/integration/setup',()=>({startTestDatabase:async()=>({url:'postgresql://test@127.0.0.1:55001/isolated',stop:mocks.stop})}));
afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();vi.clearAllMocks();});
test('normal E2E runner always selects isolated output even if parent is staging',async()=>{
 vi.stubEnv('TRAVELI_BUILD_TARGET','staging');await import('../../../scripts/run-e2e');
 expect(mocks.execute.mock.calls[0][2].env.TRAVELI_BUILD_TARGET).toBe('e2e');expect(mocks.stop).toHaveBeenCalledOnce();
});
test('default E2E port never competes with the live preview',async()=>{
 vi.stubEnv('TRAVELI_E2E_PORT',undefined);expect((await import('../../../tests/e2e/origin')).appOrigin).toBe('http://127.0.0.1:3001');
});
