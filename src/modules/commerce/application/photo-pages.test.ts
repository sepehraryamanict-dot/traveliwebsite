vi.mock('../../gallery/catalog-schema',()=>({catalogReady:async()=>false}));
vi.mock('../../gallery/service',()=>({galleryItemWithoutOffer:async()=>null}));
vi.mock('../../../lib/auth/viewer',()=>({viewerId:async()=>null}));
import {beforeEach,expect,test,vi} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';import {createElement} from 'react';
const m=vi.hoisted(()=>({user:vi.fn(),role:vi.fn(),read:vi.fn(),page:vi.fn(),licenses:vi.fn(),adminRead:vi.fn(),adminList:vi.fn(),publicDetail:vi.fn(),review:vi.fn(),redirect:vi.fn(),notFound:vi.fn()}));
vi.mock('../../../lib/auth/guards',()=>({requireUser:m.user,requireRole:m.role}));
vi.mock('../infrastructure/photo-runtime',()=>({photoOrderReader:m,photoOfferReader:m,photoCheckout:()=>m}));
vi.mock('next/navigation',()=>({redirect:m.redirect,notFound:m.notFound}));
vi.mock('../../../components/commerce/photo-forms',()=>({PhotoActionForm:()=>null,PhotoPurchaseForm:()=>null,PhotoDefinitionForm:()=>null}));
import Receipt from '../../../app/fa/account/photos/[id]/page';import PublicPhoto,{generateMetadata as photoMetadata} from '../../../app/fa/gallery/[id]/page';import AdminOrders from '../../../app/fa/admin/photo-orders/page';
import AdminOrder from '../../../app/fa/admin/photo-orders/[id]/page';
import {PhotoReceipt} from '../../../components/commerce/photo-receipt';
import type {PhotoOrderView} from '../infrastructure/photo-checkout';
const order=():PhotoOrderView=>({id:'order',number:'PHO-ORDER',galleryItemId:'photo',offerId:'offer',definition:{title:'مجوز منتشرشده',description:'توضیحات',licenseName:'مجوز نمونه',licenseVersion:'v1',terms:'شرایط منتشرشده فقط برای فایل نمونه',currency:'IRR',priceMinor:'100'},licenseType:'NON_EXCLUSIVE',deliveryPolicy:'PURCHASED_ORIGINAL',status:'PENDING',paymentStatus:'PENDING',subtotalMinor:'100',taxMinor:'0',amountMinor:'100',currency:'IRR',policyVersion:'dev-v1',createdAt:new Date(0).toISOString(),expiresAt:new Date(999999).toISOString(),license:null,refund:null});
beforeEach(()=>{vi.resetAllMocks();m.user.mockResolvedValue({id:'owner'});m.role.mockResolvedValue({id:'admin'});m.redirect.mockImplementation((p:string)=>{throw new Error(p);});m.notFound.mockImplementation(()=>{throw new Error('404');});});
test('private receipt redirects guests and never performs an unscoped read',async()=>{m.user.mockRejectedValue(new Error('AUTH_REQUIRED'));await expect(Receipt({params:Promise.resolve({id:'order'})})).rejects.toThrow('/fa/login');expect(m.read).not.toHaveBeenCalled();});
test('receipt pending payment has no downloadable original; verified active license does',()=>{
 const pending=renderToStaticMarkup(createElement(PhotoReceipt,{order:order()}));expect(pending).not.toContain('/download');expect(pending).toContain('در انتظار پرداخت');
 const paid={...order(),status:'PAID',paymentStatus:'PAID',license:{id:'license',status:'ACTIVE',acquiredAt:new Date(0).toISOString(),firstDownloadedAt:null}};
 expect(renderToStaticMarkup(createElement(PhotoReceipt,{order:paid}))).toContain('/api/photos/licenses/license/download');
 expect(renderToStaticMarkup(createElement(PhotoReceipt,{order:{...paid,refund:{id:'refund',status:'APPROVED',version:1,amountMinor:'100',currency:'IRR',policyVersion:'dev'}}}))).not.toContain('/download');
});
test('owner receipt reads only the fresh owner and maps another-owner ID to404',async()=>{m.read.mockRejectedValue(new Error('NOT_FOUND'));await expect(Receipt({params:Promise.resolve({id:'foreign'})})).rejects.toThrow('404');expect(m.read).toHaveBeenCalledWith('owner','foreign');});
test('admin member denial never queries order history',async()=>{m.role.mockRejectedValue(new Error('FORBIDDEN'));expect(renderToStaticMarkup(await AdminOrders({searchParams:Promise.resolve({})}))).toContain('دسترسی');expect(m.adminList).not.toHaveBeenCalled();});
test('Admin refund review displays retained request reasons but never raw private metadata',async()=>{
 m.adminRead.mockResolvedValue({...order(),events:[{id:'event',action:'photo_refund.requested',createdAt:new Date(0).toISOString(),metadata:{reason:'دلیل واقعی درخواست کاربر',privateKey:'DO_NOT_RENDER_RAW_METADATA'}}]});
 const html=renderToStaticMarkup(await AdminOrder({params:Promise.resolve({id:'order'})}));expect(html).toContain('دلیل واقعی درخواست کاربر');expect(html).not.toContain('DO_NOT_RENDER_RAW_METADATA');
});
test('unpublished photo has no public detail; public page exposes published text without internal original fields',async()=>{
 m.publicDetail.mockResolvedValue(null);await expect(PublicPhoto({params:Promise.resolve({id:'photo'})})).rejects.toThrow('404');
 m.publicDetail.mockResolvedValue({id:'offer',galleryItemId:'photo',title:'مجوز منتشرشده',description:'شرح عمومی',terms:'شرایط عمومی',licenseName:'مجوز نمونه',licenseVersion:'v1',currency:'IRR',priceMinor:'100',requiredEntitlement:'gallery.public',publicPreview:'پیش‌نمایش عمومی'});m.user.mockRejectedValue(new Error('AUTH_REQUIRED'));
 const html=renderToStaticMarkup(await PublicPhoto({params:Promise.resolve({id:'photo'})}));expect(html).toContain('مجوز منتشرشده');expect(html).toContain('/fa/login');expect(html).not.toContain('originalMediaId');expect(html).not.toContain('licensed/');
});

test('publication between public read and checkout review requires refresh before purchase',async()=>{
 m.publicDetail.mockResolvedValue({id:'offer',galleryItemId:'photo',revisionId:'old',...order().definition,publicPreview:'نمونه عمومی'});
 m.review.mockResolvedValue({digest:'new-digest',ownedOrderId:null,quote:{revisionId:'new',amountMinor:'200',currency:'IRR',definition:{...order().definition,terms:'شرایط تازه و دیده‌نشده'}}});
 const html=renderToStaticMarkup(await PublicPhoto({params:Promise.resolve({id:'photo'})}));
 expect(html).toContain('شرایط این مجوز تغییر کرده است');expect(html).toContain('/fa/gallery/photo');expect(html).not.toContain('مبلغ تأیید سفارش');
});



test('missing commercial publication is not advertised as an indexable photo',async()=>{
 m.publicDetail.mockResolvedValue(null);
 expect((await photoMetadata({params:Promise.resolve({id:'missing'})})).robots).toEqual({index:false,follow:false});
});
