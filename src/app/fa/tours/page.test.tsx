import {expect,test,vi,beforeEach} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const read=vi.hoisted(()=>vi.fn());
vi.mock('../../../modules/tours/infrastructure/published',()=>({readPublishedTours:read}));
import Tours,{generateMetadata} from './page';
beforeEach(()=>vi.resetAllMocks());
test('invalid filters never query tours',async()=>{const html=renderToStaticMarkup(await Tours({searchParams:Promise.resolve({category:['nature','domestic']})}));expect(html).toContain('فیلتر نامعتبر');expect(read).not.toHaveBeenCalled();});
test('database errors are not represented as empty catalog',async()=>{read.mockRejectedValue(new Error('DB_DOWN'));await expect(Tours({searchParams:Promise.resolve({})})).rejects.toThrow('DB_DOWN');});
test('filtered listing canonical is stable and noindex',async()=>{const m=await generateMetadata({searchParams:Promise.resolve({category:'nature'})});expect(m.robots).toEqual({index:false,follow:false});expect(m.alternates?.canonical).toMatch(/\/fa\/tours$/);});
