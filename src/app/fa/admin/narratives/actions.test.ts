import {beforeEach,expect,test,vi} from 'vitest';
const mocks=vi.hoisted(()=>({role:vi.fn(),get:vi.fn(),create:vi.fn(),edit:vi.fn(),move:vi.fn(),redirect:vi.fn(),revalidate:vi.fn()}));
vi.mock('../../../../lib/auth/guards',()=>({requireRole:mocks.role}));vi.mock('../../../../modules/narrative/infrastructure',()=>({narrativeRepository:{get:mocks.get},narrativeService:{create:mocks.create,edit:mocks.edit,move:mocks.move}}));vi.mock('next/cache',()=>({revalidatePath:mocks.revalidate}));vi.mock('next/navigation',()=>({redirect:mocks.redirect}));
import {createNarrative,editNarrative,moveNarrative} from './actions';
beforeEach(()=>{vi.resetAllMocks();mocks.role.mockResolvedValue({id:'admin',roles:[{role:'Admin'}]});});
function data(){const form=new FormData();for(const [key,value] of Object.entries({kind:'EXPERIENCE',slug:'child',title:'عنوان',body:'متن حفظ‌شده',role:'Admin'}))form.set(key,value);form.append('journeyIds','parent');return form;}
test('every action independently rejects members before parse/query/mutation',async()=>{
 mocks.role.mockRejectedValue(new Error('FORBIDDEN'));for(const result of [await createNarrative({status:'idle'},data()),await editNarrative('id',1,{status:'idle'},data()),await moveNarrative('id',1,'Published',{status:'idle'},data())])expect(result.code).toBe('FORBIDDEN');expect(mocks.get).not.toHaveBeenCalled();expect(mocks.create).not.toHaveBeenCalled();expect(mocks.edit).not.toHaveBeenCalled();expect(mocks.move).not.toHaveBeenCalled();
});
test('stale edit retains all typed fields and does not retry or revalidate',async()=>{
 mocks.get.mockResolvedValue({kind:'EXPERIENCE'});mocks.edit.mockRejectedValue(new Error('CONFLICT'));expect(await editNarrative('id',1,{status:'idle'},data())).toMatchObject({code:'CONFLICT',values:{body:'متن حفظ‌شده',journeyIds:['parent']}});expect(mocks.edit).toHaveBeenCalledTimes(1);expect(mocks.revalidate).not.toHaveBeenCalled();
});
test('creation takes actor roles from verified session and forces fa then redirects outside catch',async()=>{
 mocks.create.mockResolvedValue({id:'new'});mocks.redirect.mockImplementation(()=>{throw new Error('REDIRECT_EDITOR');});await expect(createNarrative({status:'idle'},data())).rejects.toThrow('REDIRECT_EDITOR');expect(mocks.create.mock.calls[0][0]).toEqual({id:'admin',roles:['Admin']});expect(mocks.create.mock.calls[0][1]).toMatchObject({kind:'EXPERIENCE',locale:'fa'});
});
