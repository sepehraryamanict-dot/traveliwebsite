'use client';
import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BrandLogo } from './brand-logo';
import { usePathname } from 'next/navigation';
import { PublicNavigation } from './public-navigation';
import { PublicFooter } from './public-footer';
import { storefrontAt, storefrontBrands } from './storefront-brand';
import { storefrontPaths, type Storefront } from '../../modules/products/domain/types';
import {StoreCategoryMenu} from './store-category-menu';
import type {CategoryNode} from '../../modules/products/domain/taxonomy';
import type {ContactLinks} from '../../modules/content/domain/contact-links';
import type {DestinationMenuItem} from '../../modules/destinations/infrastructure/published';
import {TravelShopHeader} from './travel-shop-header';
import {JeweliHeader} from './jeweli-header';
import {useHomeDark} from '../home/home-theme';

export function StorefrontHeader({ storefront,categories }: { storefront: Storefront;categories:readonly CategoryNode[] }) {
  return storefront==='TRAVEL_SHOP'?<TravelShopHeader categories={categories}/>:storefront==='JEWELI'?<JeweliHeader/>:<ClassicStorefrontHeader storefront={storefront} categories={categories}/>;
}
function ClassicStorefrontHeader({ storefront,categories }: { storefront: Storefront;categories:readonly CategoryNode[] }) {
  const pathname=usePathname();
  const brand = storefrontBrands[storefront];
  const base = storefrontPaths[storefront];
  const [openPath, setOpenPath] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const open = openPath === pathname;
  return <header className="store-header" onKeyDown={event => { if (event.key === 'Escape' && open) { setOpenPath(null); toggle.current?.focus(); } }}>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Preserve full document navigation across the English locale boundary. */}
    <div className="store-bridge"><div className="store-container flex items-center justify-between gap-3"><Link href="/fa" aria-label="بازگشت به تراولی"><BrandLogo /></Link><span className="flex items-center gap-5"><span>بخشی از جهان TRAVELI</span><a href="/en/coming-soon" lang="en" dir="ltr">English</a></span></div></div>
    <div className="store-container store-masthead"><Link href={base} className="store-wordmark" aria-label={`${brand.name}؛ صفحه اصلی فروشگاه`}><span lang="en" dir="ltr">{brand.wordmark}</span><span className="store-wordmark-caption">{brand.name} / {brand.subtitle}</span></Link><nav aria-label={`خدمات ${brand.name}`} className="store-services"><Link href={`/fa/search?type=${brand.searchKind}`}>جست‌وجو</Link><Link href="/fa/account">حساب من</Link><Link href="/fa/cart">سبد خرید</Link></nav><button ref={toggle} type="button" className="store-menu-toggle" aria-label={open ? `بستن منوی ${brand.name}` : `باز کردن منوی ${brand.name}`} aria-expanded={open} aria-controls="store-local-menu" onClick={() => setOpenPath(open ? null : pathname)}>منو</button></div>
    <nav id="store-local-menu" aria-label={`دسته‌بندی‌های ${brand.name}`} className={`store-local-nav ${open ? 'is-open' : ''}`}><div className="store-container"><Link href={base} aria-current={pathname === base ? 'page' : undefined} onClick={() => setOpenPath(null)}>همهٔ مجموعه</Link><StoreCategoryMenu key={pathname} storefront={storefront} base={base} categories={categories} onNavigate={()=>setOpenPath(null)}/><Link href={`${base}#store-guide`} onClick={() => setOpenPath(null)}>راهنمای انتخاب</Link></div></nav>
  </header>;
}

function StorefrontFooter({ storefront }: { storefront: Storefront }) {
  const brand = storefrontBrands[storefront];
  return <footer className="store-footer"><div className="store-container store-footer-grid"><div><Link href={storefrontPaths[storefront]} className="store-footer-name">{brand.name}</Link><p className="mt-4 text-sm leading-8">{brand.subtitle}</p><p className="mt-2 text-sm leading-8">هویت مستقل؛ حساب و سبد خرید مشترک با تراولی.</p></div><nav aria-label={`پیوندهای ${brand.name}`} className="grid content-start gap-1"><Link href="/fa/account/orders">سفارش‌های من</Link><Link href="/fa/contact">ارتباط و پرسش‌ها</Link><Link href="/fa/account/privacy">حریم خصوصی حساب</Link></nav><nav aria-label="کشف فروشگاه‌های تراولی" className="grid content-start gap-1"><p className="mb-3 text-sm font-bold">جهان‌های دیگر تراولی</p>{(Object.keys(storefrontBrands) as Storefront[]).filter(key => key !== storefront).map(key => <Link key={key} href={storefrontPaths[key]}>{storefrontBrands[key].name}</Link>)}<Link href="/fa">بازگشت به تراولی</Link></nav></div><div className="store-container store-footer-note">اطلاعات و شرایط هر محصول را پیش از انتخاب بررسی کنید. نمایش محصول به‌تنهایی به معنی امکان خرید نیست.</div></footer>;
}

export function SiteFrame({ children,contactLinks,destinationMenu }: { children: ReactNode;contactLinks?:Readonly<ContactLinks>;destinationMenu?:DestinationMenuItem[] }) {
  const dark=useHomeDark();
  const pathname = usePathname();
  const storefront = pathname==='/fa/compare'?'TRAVEL_SHOP':storefrontAt(pathname);
  const equipmentPage=pathname==='/fa/compare'||(pathname.startsWith('/fa/travel-shop/')&&pathname!=='/fa/travel-shop/');
  if (!storefront) return <><PublicNavigation contactLinks={contactLinks} destinationMenu={destinationMenu}/>{children}<PublicFooter dark={dark} /></>;
  return <div data-storefront={storefront} data-footer-theme={dark?'dark':'light'} data-equipment-theme={storefront==='TRAVEL_SHOP'?(dark?'dark':'light'):undefined} className={`storefront storefront--${storefrontBrands[storefront].theme}${equipmentPage?' equipment-pages':''}`}>{storefront==='SOUVENIR_SHOP'&&<PublicNavigation contactLinks={contactLinks} destinationMenu={destinationMenu}/>} {children}<StorefrontFooter storefront={storefront} /></div>;
}
