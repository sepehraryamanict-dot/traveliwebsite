import {beforeEach,expect,test,vi} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({role:vi.fn(),list:vi.fn(),get:vi.fn(),choices:vi.fn(),published:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:mocks.role}));vi.mock('../../../../modules/narrative/infrastructure',()=>({narrativeRepository:{list:mocks.list,get:mocks.get},narrativeService:{}}));vi.mock('../../../../modules/narrative/infrastructure/choices',()=>({loadNarrativeChoices:mocks.choices}));vi.mock('../../../../modules/narrative/infrastructure/published',()=>({readPublishedNarratives:mocks.published}));
vi.mock('next/navigation',()=>({redirect:()=>{throw new Error('REDIRECT_LOGIN');},notFound:()=>{throw new Error('NOT_FOUND');}}));
import Manager from './page';import Editor from './[id]/page';
beforeEach(()=>vi.resetAllMocks());
test('guests redirect before any draft or reference selector query',async()=>{
 mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));await expect(Manager()).rejects.toThrow('REDIRECT_LOGIN');await expect(Editor({params:Promise.resolve({id:'guessed'})})).rejects.toThrow('REDIRECT_LOGIN');expect(mocks.list).not.toHaveBeenCalled();expect(mocks.get).not.toHaveBeenCalled();expect(mocks.choices).not.toHaveBeenCalled();expect(mocks.published).not.toHaveBeenCalled();
});
test('ordinary members see controlled denial before queries',async()=>{
 mocks.role.mockRejectedValue(new Error('FORBIDDEN'));expect(renderToStaticMarkup(await Manager())).toContain('دسترسی مجاز نیست');expect(renderToStaticMarkup(await Editor({params:Promise.resolve({id:'guessed'})}))).toContain('دسترسی مجاز نیست');expect(mocks.get).not.toHaveBeenCalled();expect(mocks.list).not.toHaveBeenCalled();expect(mocks.choices).not.toHaveBeenCalled();
});
test('missing authorized editor is404',async()=>{
 mocks.role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});mocks.get.mockRejectedValue(new Error('NOT_FOUND'));await expect(Editor({params:Promise.resolve({id:'missing'})})).rejects.toThrow('NOT_FOUND');expect(mocks.choices).not.toHaveBeenCalled();
});
