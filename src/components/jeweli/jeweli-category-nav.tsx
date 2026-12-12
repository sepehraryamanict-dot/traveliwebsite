'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {StoreCategoryMenu} from '../navigation/store-category-menu';
import type {CategoryNode} from '../../modules/products/domain/taxonomy';

export function JeweliCategoryNav({categories}:{categories:readonly CategoryNode[]}){
 const pathname=usePathname();
 return <nav id="jeweli-category-nav" className="jeweli-boutique-categories jeweli-category-ribbon" aria-label="دسته‌بندی‌های جوولی"><div className="store-container"><Link className="jeweli-boutique-all" href="/fa/jeweli#store-catalog">تمام زیورآلات</Link><StoreCategoryMenu key={pathname} storefront="JEWELI" base="/fa/jeweli" categories={categories} onNavigate={()=>{}}/><Link className="jeweli-boutique-guide" href="/fa/jeweli#store-guide">راهنمای انتخاب زیورآلات</Link></div></nav>;
}
