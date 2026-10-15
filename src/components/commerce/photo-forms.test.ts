import {expect,test,vi} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';import {createElement} from 'react';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock('../../app/fa/account/photos/actions',()=>({confirmPhoto:vi.fn(),simulatePhoto:vi.fn(),cancelPhoto:vi.fn(),requestPhotoRefund:vi.fn(),reviewPhotoRefund:vi.fn(),executePhotoRefund:vi.fn()}));
vi.mock('../../app/fa/admin/photos/actions',()=>({createPhoto:vi.fn(),editPhoto:vi.fn(),movePhoto:vi.fn()}));
import {PhotoDefinitionForm,PhotoPurchaseForm,PhotoActionForm} from './photo-forms';
test('all photo mutation forms are disabled until client readiness',()=>{
 for(const element of [createElement(PhotoDefinitionForm,{choices:{items:[{id:'photo',title:'تصویر'}],originals:[{key:'sample',label:'نمونه'}]}}),createElement(PhotoPurchaseForm,{offerId:'offer',digest:'digest',requestKey:'key'}),createElement(PhotoActionForm,{id:'order',kind:'request',label:'درخواست'})]){const html=renderToStaticMarkup(element);expect(html).toContain('<fieldset disabled=""');expect(html).toContain('در حال آماده‌سازی فرم');}
});
test('photo selectors have separate exact labels independent of option text',()=>{
 const html=renderToStaticMarkup(createElement(PhotoDefinitionForm,{choices:{items:[{id:'photo',title:'OPTION-TEXT'}],originals:[{key:'sample',label:'ORIGINAL-OPTION'}]}}));
 expect(html).toMatch(/<label for="[^"]+-gallery">تصویر گالری<\/label><select id="[^"]+-gallery"/);
 expect(html).toMatch(/<label for="[^"]+-original">اصل نمونهٔ خصوصی<\/label><select id="[^"]+-original"/);
});
test('retained textarea values cannot become part of the accessible field label',()=>{
 const request=renderToStaticMarkup(createElement(PhotoActionForm,{id:'order',kind:'request',label:'ثبت درخواست'}));expect(request).toMatch(/دلیل عملیات<\/label><textarea/);
 const definition={title:'عنوان',description:'متن موجود',licenseName:'مجوز',licenseVersion:'v1',terms:'شرایط موجود و معتبر برای فایل نمونه',originalMediaId:'private',currency:'IRR',priceMinor:'100'};
 const edit=renderToStaticMarkup(createElement(PhotoDefinitionForm,{id:'offer',version:1,definition}));expect(edit).toMatch(/شرایط استفاده<\/label><textarea/);
});
