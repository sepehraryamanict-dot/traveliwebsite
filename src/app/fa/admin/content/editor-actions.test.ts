import { beforeEach, expect, test, vi } from 'vitest';
const mocks=vi.hoisted(()=>({role:vi.fn(),edit:vi.fn(),move:vi.fn(),issue:vi.fn(),revalidate:vi.fn(),redirect:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:mocks.role}));
vi.mock('../../../../modules/content/infrastructure',()=>({contentService:{edit:mocks.edit,move:mocks.move},previewService:{issue:mocks.issue}}));
vi.mock('next/cache',()=>({revalidatePath:mocks.revalidate}));
vi.mock('next/navigation',()=>({redirect:mocks.redirect}));
import { editContentControlled, moveContentControlled, issuePreviewControlled } from './actions';
beforeEach(()=>{vi.resetAllMocks();mocks.role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});});
function data(){const form=new FormData();form.set('title','متن تازه');form.set('body','PRIVATE_TYPED_COPY');return form;}
test('stale editorial edits retain typed fields and do not blindly refresh or retry',async()=>{
  mocks.edit.mockRejectedValue(new Error('CONFLICT'));
  expect(await editContentControlled('id',1,{status:'idle'},data())).toMatchObject({code:'CONFLICT',values:{title:'متن تازه',body:'PRIVATE_TYPED_COPY'}});
  expect(mocks.edit).toHaveBeenCalledTimes(1);expect(mocks.revalidate).not.toHaveBeenCalled();
});
test('role is independently checked before editorial edits moves and preview issuance',async()=>{
  mocks.role.mockRejectedValue(new Error('FORBIDDEN'));
  for(const result of [await editContentControlled('id',1,{status:'idle'},data()),await moveContentControlled('id',1,'Published',{status:'idle'},data()),await issuePreviewControlled('id',{status:'idle'},data())])expect(result.code).toBe('FORBIDDEN');
  expect(mocks.edit).not.toHaveBeenCalled();expect(mocks.move).not.toHaveBeenCalled();expect(mocks.issue).not.toHaveBeenCalled();
});
