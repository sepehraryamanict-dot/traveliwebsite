import React from 'react';
import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:()=>{}})}));
import {ServiceReviewList} from './service-review-list';
import {ReviewForm} from './review-form';
import {reviewDetailHref} from '../../modules/ratings/domain/review-links';
test('service public text is escaped, trust remains unverified, and unavailable differs from unrated',()=>{
 const unavailable=renderToStaticMarkup(<ServiceReviewList data={{status:'unavailable'}}/>);
 expect(unavailable).toContain('موقتاً');expect(unavailable).not.toContain('هنوز ارزیابی نشده');
 const empty=renderToStaticMarkup(<ServiceReviewList data={{status:'ready',summary:{count:0,sum:'0',average:null},reviews:[]}}/>);expect(empty).toContain('هنوز ارزیابی نشده');
 const html=renderToStaticMarkup(<ServiceReviewList data={{status:'ready',summary:{count:1,sum:'4',average:4},reviews:[{id:'test',score:4,body:'<script>BAD</script>',createdAt:'2026-10-21T00:00:00.000Z',trustLabel:'تجربهٔ تأییدنشده'}]}}/>);
 expect(html).toContain('تجربهٔ تأییدنشده');expect(html).toContain('&lt;script&gt;BAD&lt;/script&gt;');expect(html).not.toContain('<script>BAD');expect(html).not.toContain('Verified Booking');
});
test('shared forms preserve purchase defaults and use service wording and service history links for services',()=>{
 const action=async()=>({status:'idle' as const});
 expect(renderToStaticMarkup(<ReviewForm action={action}/>)).toContain('تجربهٔ این خرید');
 const service=renderToStaticMarkup(<ReviewForm action={action} context="service"/>);
 expect(service).not.toContain('این خرید');expect(service).toContain('تجربهٔ تأییدنشده');
 expect(reviewDetailHref('service','review-1')).toBe('/fa/account/service-reviews/review-1');
 expect(reviewDetailHref('purchase','review-1')).toBe('/fa/account/reviews/review-1');
});
