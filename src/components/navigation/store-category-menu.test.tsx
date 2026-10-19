import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,test} from 'vitest';
import {StoreCategoryMenu} from './store-category-menu';
import {catalogTaxonomy,type CategoryNode} from '../../modules/products/domain/taxonomy';
test('navigation follows the persisted reparenting, names and order used by filtering',()=>{
 const rows:CategoryNode[]=catalogTaxonomy.filter(c=>c.storefront==='TRAVEL_SHOP').map(c=>({...c,...(c.slug==='tents'?{parentId:'travel-hiking',name:'چادر سبک'}:{}),...(c.slug==='camping'?{sortOrder:0}:{}),...(c.slug==='hiking'?{sortOrder:2}:{} )}));
 const html=renderToStaticMarkup(createElement(StoreCategoryMenu,{storefront:'TRAVEL_SHOP',base:'/fa/travel-shop',categories:rows,onNavigate:()=>{}}));
 const hiking=html.slice(html.indexOf('id="category-hiking"'),html.indexOf('id="category-hiking"')+1600);
 expect(hiking).toContain('href="/fa/travel-shop?category=tents"');expect(hiking).toContain('چادر سبک');
 expect(html.indexOf('href="/fa/travel-shop?category=camping"')).toBeLessThan(html.indexOf('href="/fa/travel-shop?category=hiking"'));
});
