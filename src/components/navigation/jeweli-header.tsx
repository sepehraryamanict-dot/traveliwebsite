'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {MagnifyingGlassIcon} from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import {UserIcon} from '@phosphor-icons/react/dist/ssr/User';
import {ShoppingCartIcon} from '@phosphor-icons/react/dist/ssr/ShoppingCart';
import {ListIcon} from '@phosphor-icons/react/dist/ssr/List';
import {XIcon} from '@phosphor-icons/react/dist/ssr/X';
import {BrandLogo} from './brand-logo';
import {StoreCategoryMenu} from './store-category-menu';
import type {CategoryNode} from '../../modules/products/domain/taxonomy';
const links=[['تراولی','/fa'],['مقاصد سفر','/fa/destinations'],['تور و رویداد','/fa/tours'],['گالری','/fa/gallery'],['اقامتگاه‌ها','/fa/stays'],['تجهیزات سفر','/fa/travel-shop'],['سوغات','/fa/souvenirs'],['دربارهٔ الی','/fa/about-eli'],['ارتباط','/fa/contact']] as const;
export function JeweliHeader({categories}:{categories:readonly CategoryNode[]}){
 const pathname=usePathname()??'/fa/jeweli',root=useRef<HTMLElement>(null),toggle=useRef<HTMLButtonElement>(null),[openPath,setOpenPath]=useState<string|null>(null),open=openPath===pathname;
 const close=()=>setOpenPath(null);
 useEffect(()=>{const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpenPath(null);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 return <header ref={root} className="jeweli-boutique-header" data-menu-open={open} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))close();}} onKeyDown={e=>{if(e.key==='Escape'&&open){close();toggle.current?.focus();}}}>
  <div className="store-container jeweli-boutique-mainbar"><div className="jeweli-boutique-brand"><Link href="/fa" aria-label="بازگشت به تراولی" onClick={close}><BrandLogo/></Link><Link className="jeweli-boutique-wordmark" href="/fa/jeweli" aria-label="جوولی؛ صفحهٔ اصلی فروشگاه" onClick={close}><span lang="en" dir="ltr">JEWELI</span><small>زیورهایی برای روایتِ تو</small></Link></div>
   <nav id="jeweli-site-links" className="jeweli-boutique-site-links" aria-label="صفحات مهم تراولی">{links.map(([name,href])=><Link key={href} href={href} onClick={close} aria-current={pathname===href?'page':undefined}>{name}</Link>)}</nav>
   <nav className="jeweli-boutique-tools" aria-label="خدمات جوولی"><Link href="/fa/search?type=jeweli" aria-label="جست‌وجوی زیورآلات" title="جست‌وجو" onClick={close}><MagnifyingGlassIcon size={21} aria-hidden="true"/></Link><Link href="/fa/account" aria-label="حساب من" title="حساب من" onClick={close}><UserIcon size={21} aria-hidden="true"/></Link><Link href="/fa/cart" aria-label="سبد خرید" title="سبد خرید" onClick={close}><ShoppingCartIcon size={21} aria-hidden="true"/></Link>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Preserve full document navigation to the existing English boundary. */}
    <a href="/en/coming-soon" lang="en" dir="ltr" aria-label="English — coming soon">EN</a>
   </nav><button type="button" ref={toggle} className="jeweli-boutique-toggle" aria-expanded={open} aria-controls="jeweli-site-links jeweli-category-nav" aria-label={open?'بستن منوی جوولی':'باز کردن منوی جوولی'} onClick={()=>setOpenPath(open?null:pathname)}>{open?<XIcon size={23} aria-hidden="true"/>:<ListIcon size={23} aria-hidden="true"/>}<span className="sr-only">منو</span></button>
  </div>
  <nav id="jeweli-category-nav" className="jeweli-boutique-categories" aria-label="دسته‌بندی‌های جوولی"><div className="store-container"><Link className="jeweli-boutique-all" href="/fa/jeweli#store-catalog" onClick={close}>تمام زیورآلات</Link><StoreCategoryMenu key={pathname} storefront="JEWELI" base="/fa/jeweli" categories={categories} onNavigate={close}/><Link className="jeweli-boutique-guide" href="/fa/jeweli#store-guide" onClick={close}>راهنمای انتخاب زیورآلات</Link></div></nav>
 </header>;
}
