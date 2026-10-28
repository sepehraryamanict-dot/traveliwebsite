import {expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('../../app/fa/partners/actions',()=>({partnerCommand:async()=>({status:'idle'})}));
import {ApplicationForm,FormMessage} from './forms';
it('service preselection renders service inputs without silently choosing goods fields',()=>{const html=renderToStaticMarkup(<ApplicationForm channel="STAYS"/>);expect(html).toContain('name="licenseInformation"');expect(html).not.toContain('name="sku"');expect(html.match(/<input[^>]*value="STAYS"[^>]*>/)?.[0]).toContain('checked');expect(html).not.toContain('name="ownerId"');});
it('renders actionable field failures and preserves a private draft recovery path',()=>{const html=renderToStaticMarkup(<FormMessage state={{status:'error',code:'CONFLICT',message:'نسخه تغییر کرده',fields:{'goods.priceMinor':'نامعتبر'}}}/>);expect(html).toContain('role="alert"');expect(html).toContain('قیمت پیشنهادی');expect(html).toContain('target="_blank"');});
