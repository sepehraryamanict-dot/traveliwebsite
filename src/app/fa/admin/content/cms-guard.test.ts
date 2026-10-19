import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks=vi.hoisted(()=>({role:vi.fn(),find:vi.fn(),media:vi.fn(),redirect:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:mocks.role}));
vi.mock('../../../../lib/db',()=>({db:{content:{findMany:mocks.find}}}));
vi.mock('../../../../modules/content/infrastructure',()=>({mediaRepository:{list:mocks.media}}));
vi.mock('./actions',()=>({createContent:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:mocks.redirect}));
import Page from './page';
beforeEach(()=>{vi.resetAllMocks();});
test('CMS list redirects guests before content or media reads',async()=>{
  mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));mocks.redirect.mockImplementation(()=>{throw new Error('LOGIN');});
  await expect(Page()).rejects.toThrow('LOGIN');expect(mocks.find).not.toHaveBeenCalled();expect(mocks.media).not.toHaveBeenCalled();
});
test('CMS list denies members with controlled output before private reads',async()=>{
  mocks.role.mockRejectedValue(new Error('FORBIDDEN'));
  expect(renderToStaticMarkup(await Page())).toContain('دسترسی مجاز نیست');expect(mocks.find).not.toHaveBeenCalled();expect(mocks.media).not.toHaveBeenCalled();
});
