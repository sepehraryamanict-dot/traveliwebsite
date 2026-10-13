import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks=vi.hoisted(()=>({role:vi.fn(),find:vi.fn(),create:vi.fn(),redirect:vi.fn(),revalidate:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:mocks.role}));
vi.mock('../../../../lib/db',()=>({db:{content:{findMany:mocks.find}}}));
vi.mock('../../../../modules/content/infrastructure',()=>({contentService:{create:mocks.create}}));
vi.mock('next/navigation',()=>({redirect:mocks.redirect}));
vi.mock('next/cache',()=>({revalidatePath:mocks.revalidate}));
vi.mock('../../../../components/content/page-form',()=>({PageCreateForm:()=>null}));
import Page from './page';
import { createPage } from './actions';
beforeEach(()=>{vi.resetAllMocks();mocks.role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});mocks.find.mockResolvedValue([]);});
function data(){const form=new FormData();for(const [key,value] of Object.entries({slug:'contact',title:'ارتباط',body:'متن',kind:'news',locale:'en',role:'Super Admin'}))form.set(key,value);return form;}
test('guest redirect and member denial happen before any draft query',async()=>{
  mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));mocks.redirect.mockImplementation(()=>{throw new Error('LOGIN');});
  await expect(Page()).rejects.toThrow('LOGIN');expect(mocks.find).not.toHaveBeenCalled();
  mocks.role.mockRejectedValue(new Error('FORBIDDEN'));
  expect(renderToStaticMarkup(await Page())).toContain('دسترسی مجاز نیست');expect(mocks.find).not.toHaveBeenCalled();
});
test('action independently rejects unauthorized callers and never creates a draft',async()=>{
  mocks.role.mockRejectedValue(new Error('FORBIDDEN'));
  expect(await createPage({status:'idle'},data())).toMatchObject({status:'error',code:'FORBIDDEN'});expect(mocks.create).not.toHaveBeenCalled();
});
test('canonical action values ignore client kind locale and role and redirect after creation',async()=>{
  mocks.create.mockResolvedValue({id:'created'});mocks.redirect.mockImplementation(()=>{throw new Error('EDITOR');});
  await expect(createPage({status:'idle'},data())).rejects.toThrow('EDITOR');
  expect(mocks.create).toHaveBeenCalledWith({id:'admin',roles:['Admin']},{slug:'contact',title:'ارتباط',body:'متن',kind:'page',locale:'fa'});
  expect(mocks.redirect).toHaveBeenCalledWith('/fa/admin/content/created');
});
test('duplicate page does not silently overwrite and retains editor values',async()=>{
  mocks.create.mockRejectedValue({code:'P2002'});
  expect(await createPage({status:'idle'},data())).toMatchObject({code:'DUPLICATE',values:{slug:'contact',title:'ارتباط',body:'متن'}});
  expect(mocks.redirect).not.toHaveBeenCalled();
});
