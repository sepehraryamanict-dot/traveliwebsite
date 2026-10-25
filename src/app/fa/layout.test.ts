import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({find:vi.fn()}));
vi.mock('../../lib/db',()=>({db:{$queryRaw:async()=>[{available:false}],content:{findUnique:mocks.find}}}));
vi.mock('next/navigation',()=>({usePathname:()=>'/fa'}));
import Layout from './layout';
import LocaleLayout from '../[locale]/layout';
test('shared header resolves published contact settings and never current draft addresses',async()=>{
 mocks.find.mockResolvedValue({id:'contact',body:'Telegram: https://t.me/private_draft',publishedTitle:'ارتباط',publishedBody:'Telegram: https://t.me/public_channel',publishedAt:new Date(),publishedRevision:2});
 const html=renderToStaticMarkup(await Layout({children:'home'}));
 expect(html).toContain('href="https://t.me/public_channel"');expect(html).not.toContain('private_draft');
});
test('home locale header also consumes published contact settings rather than stale initial destinations',async()=>{
 mocks.find.mockResolvedValue({id:'contact',publishedTitle:'ارتباط',publishedBody:'Telegram: https://t.me/public_home',publishedAt:new Date(),publishedRevision:2});
 const html=renderToStaticMarkup(await LocaleLayout({children:'home',params:Promise.resolve({locale:'fa'})}));
 expect(html).toContain('href="https://t.me/public_home"');expect(html).not.toContain('href="https://t.me/eli_traveli"');
 expect(html).toContain('href="mailto:eli.traveli.acc@gmail.com"');
});
