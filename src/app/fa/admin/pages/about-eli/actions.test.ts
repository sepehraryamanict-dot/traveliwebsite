import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({role:vi.fn(),find:vi.fn(),edit:vi.fn(),create:vi.fn(),refresh:vi.fn()}));
vi.mock('../../../../../lib/auth/guards',()=>({requireRole:mocks.role}));
vi.mock('../../../../../lib/db',()=>({db:{content:{findUnique:mocks.find}}}));
vi.mock('../../../../../modules/content/infrastructure',()=>({contentService:{edit:mocks.edit,create:mocks.create}}));
vi.mock('next/cache',()=>({revalidatePath:mocks.refresh}));
vi.mock('next/navigation',()=>({redirect:()=>{throw new Error('REDIRECT');}}));
import {saveEliPage,uploadEliImage} from './actions';
import {eliDefaults,parseEliPage} from '../../../../../modules/content/domain/eli-page';
beforeEach(()=>{vi.clearAllMocks();mocks.role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});mocks.find.mockResolvedValue({kind:'page',slug:'about-eli'});});
function form(){const data=new FormData();data.set('body',JSON.stringify(eliDefaults));return data;}
test('saves validated configuration via draft content service, never direct publication',async()=>{
 await expect(saveEliPage('eli',4,{status:'idle'},form())).rejects.toThrow('REDIRECT');
 expect(mocks.edit).toHaveBeenCalledWith({id:'admin',roles:['Admin']},'eli',4,expect.objectContaining({title:'درباره الی'}));
 expect(parseEliPage(mocks.edit.mock.calls[0][3].body).copy).toEqual(eliDefaults);
 expect(mocks.create).not.toHaveBeenCalled();
});
test('rejects cross-page IDs and invalid content before writes',async()=>{
 mocks.find.mockResolvedValue({kind:'page',slug:'contact'});
 expect(await saveEliPage('contact',1,{status:'idle'},form())).toMatchObject({code:'FORBIDDEN'});
 const bad=form();bad.set('body','broken');expect(await saveEliPage(null,0,{status:'idle'},bad)).toMatchObject({code:'VALIDATION'});
 expect(mocks.edit).not.toHaveBeenCalled();expect(mocks.create).not.toHaveBeenCalled();
});
test('requires admin for saving and image uploads',async()=>{
 mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));
 expect(await saveEliPage(null,0,{status:'idle'},form())).toMatchObject({code:'FORBIDDEN'});
 expect(await uploadEliImage(new FormData())).toHaveProperty('error');expect(mocks.create).not.toHaveBeenCalled();
});
test('rejects non-image bytes without creating files',async()=>{
 const data=new FormData();data.set('file',new File(['not an image'],'bad.png',{type:'image/png'}));
 expect(await uploadEliImage(data)).toHaveProperty('error');
});
