import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks=vi.hoisted(()=>({role:vi.fn(),find:vi.fn(),redirect:vi.fn(),notFound:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:mocks.role}));
vi.mock('../../../../lib/db',()=>({db:{content:{findUnique:mocks.find,findUniqueOrThrow:mocks.find}}}));
vi.mock('next/navigation',()=>({redirect:mocks.redirect,notFound:mocks.notFound}));
vi.mock('./actions',()=>({editContent:vi.fn(),moveContent:vi.fn(),issuePreview:vi.fn()}));
vi.mock('../../../../components/content/editor-form',()=>({EditorialForm:()=>null,EditorialWorkflow:()=>null}));
import Editor from './[id]/page';
const props=()=>({params:Promise.resolve({id:'missing'}),searchParams:Promise.resolve({})});
beforeEach(()=>{vi.resetAllMocks();mocks.role.mockResolvedValue({id:'admin'});});
test('editor redirects guests and denies members before looking up a draft',async()=>{
  mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));mocks.redirect.mockImplementation(()=>{throw new Error('LOGIN');});
  await expect(Editor(props())).rejects.toThrow('LOGIN');expect(mocks.find).not.toHaveBeenCalled();
  mocks.role.mockRejectedValue(new Error('FORBIDDEN'));
  expect(renderToStaticMarkup(await Editor(props()))).toContain('دسترسی مجاز نیست');expect(mocks.find).not.toHaveBeenCalled();
});
test('missing authorized record renders framework not-found instead of ORM exception',async()=>{
  mocks.find.mockResolvedValue(null);mocks.notFound.mockImplementation(()=>{throw new Error('NOT_FOUND');});
  await expect(Editor(props())).rejects.toThrow('NOT_FOUND');expect(mocks.notFound).toHaveBeenCalled();
});
