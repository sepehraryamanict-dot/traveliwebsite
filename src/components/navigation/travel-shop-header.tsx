'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {MagnifyingGlassIcon as MagnifyingGlass} from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import {UserIcon as User} from '@phosphor-icons/react/dist/ssr/User';
import {ShoppingCartIcon as ShoppingCart} from '@phosphor-icons/react/dist/ssr/ShoppingCart';
import {ListIcon as List} from '@phosphor-icons/react/dist/ssr/List';
import {XIcon as X} from '@phosphor-icons/react/dist/ssr/X';
import {BrandLogo} from './brand-logo';
import {TravelThemeToggle} from '../products/travel-theme-toggle';
import {useHomeDark} from '../home/home-theme';
import {StoreCategoryMenu} from './store-category-menu';
import type {CategoryNode} from '../../modules/products/domain/taxonomy';
const siteLinks=[['تراولی','/fa'],['مقاصد سفر','/fa/destinations'],['تور و رویداد','/fa/tours'],['گالری','/fa/gallery'],['اقامتگاه‌ها','/fa/stays'],['سوغات','/fa/souvenirs'],['جوولی','/fa/jeweli'],['ارتباط','/fa/contact']] as const;
export function TravelShopHeader({categories}:{categories:readonly CategoryNode[]}){
 const dark=useHomeDark();
 const pathname=usePathname(),[openPath,setOpenPath]=useState<string|null>(null),root=useRef<HTMLElement>(null),toggle=useRef<HTMLButtonElement>(null),open=openPath===pathname;
 const close=()=>setOpenPath(null);
 useEffect(()=>{const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpenPath(null);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 return <header ref={root} className="travel-shop-header" data-menu-open={open} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))close();}} onKeyDown={e=>{if(e.key==='Escape'&&open){close();toggle.current?.focus();}}}>
  <div className="store-container travel-shop-mainbar"><div className="travel-shop-brand"><Link href="/fa" aria-label="بازگشت به تراولی" onClick={close}><BrandLogo dark={dark}/></Link><Link href="/fa/travel-shop" className="travel-shop-brand-name" onClick={close}><strong>تجهیزات سفر</strong><span lang="en" dir="ltr">TRAVEL SHOP</span></Link></div>
   <nav className="travel-shop-site-links" id="travel-shop-site-links" aria-label="صفحات مهم تراولی">{siteLinks.map(([name,href])=><Link key={href} href={href} onClick={close} aria-current={pathname===href?'page':undefined}>{name}</Link>)}</nav>
   <nav className="travel-shop-tools" aria-label="خدمات تجهیزات سفر"><Link href="/fa/search?type=travel-shop" aria-label="جست‌وجوی تجهیزات سفر" onClick={close}><MagnifyingGlass size={21} aria-hidden="true"/></Link><Link href="/fa/account" aria-label="حساب من" onClick={close}><User size={21} aria-hidden="true"/></Link><Link href="/fa/cart" aria-label="سبد خرید" onClick={close}><ShoppingCart size={21} aria-hidden="true"/></Link>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- English commerce is not launched; preserve the existing locale boundary. */}
    <a href="/en/coming-soon" lang="en" dir="ltr" aria-label="English — coming soon">EN</a><TravelThemeToggle/></nav>
   <button ref={toggle} type="button" className="travel-shop-menu-toggle" aria-expanded={open} aria-controls="travel-shop-site-links travel-shop-category-nav" aria-label={open?'بستن منوی تجهیزات سفر':'باز کردن منوی تجهیزات سفر'} onClick={()=>setOpenPath(open?null:pathname)}>{open?<X size={23} aria-hidden="true"/>:<List size={23} aria-hidden="true"/>}<span className="sr-only">منو</span></button>
  </div>
  <nav id="travel-shop-category-nav" className="travel-shop-categorybar" aria-label="دسته‌بندی‌های تجهیزات سفر"><div className="store-container"><Link className="travel-shop-all" href="/fa/travel-shop#store-catalog" onClick={close}>همهٔ تجهیزات</Link><StoreCategoryMenu key={pathname} storefront="TRAVEL_SHOP" base="/fa/travel-shop" categories={categories} onNavigate={close}/><div className="travel-shop-guidance"><Link href="/fa/choosing-guide" onClick={close}>راهنمای انتخاب</Link><Link href="/fa/compare" onClick={close}>مقایسهٔ محصولات</Link></div></div></nav>
 </header>;
}
