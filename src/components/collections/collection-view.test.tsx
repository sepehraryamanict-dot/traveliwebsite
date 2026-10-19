import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,test} from 'vitest';
import {CollectionView} from './collection-view';
test('shows an honest empty collection and does not fabricate product availability',()=>{
 const html=renderToStaticMarkup(createElement(CollectionView,{collection:{id:'a',slug:'test',title:'Story',description:'Description',productIds:[],publishedAt:new Date()},products:[]}));
 expect(html).toContain('Story');expect(html).toContain('Description');expect(html).toContain('محصول منتشرشده‌ای');expect(html).toContain('href="/fa/jeweli/collections"');expect(html).not.toContain('افزودن به سبد');
});
