import React from 'react';
import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ReviewList} from './review-list';
test('public reviews show honest empty/unavailable states and safely render plain user text',()=>{
 expect(renderToStaticMarkup(<ReviewList data={null}/>)).toContain('دریافت نظرها');
 const empty=renderToStaticMarkup(<ReviewList data={{summary:{count:0,sum:'0',average:null},items:[]}}/>);
 expect(empty).toContain('هنوز ارزیابی نشده');expect(empty).not.toContain('0 از 5');
 const html=renderToStaticMarkup(<ReviewList data={{summary:{count:1,sum:'4',average:4},items:[{id:'review-a',score:4,body:'<script>BAD</script>',createdAt:'2026-10-20T10:00:00.000Z'}]}}/>);
 expect(html).toContain('&lt;script&gt;BAD&lt;/script&gt;');expect(html).not.toContain('<script>BAD');expect(html).not.toContain('userId');
});
