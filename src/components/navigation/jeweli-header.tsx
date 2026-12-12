'use client';
import Link from 'next/link';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {MagnifyingGlassIcon} from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import {UserIcon} from '@phosphor-icons/react/dist/ssr/User';
import {ShoppingCartIcon} from '@phosphor-icons/react/dist/ssr/ShoppingCart';
import {ListIcon} from '@phosphor-icons/react/dist/ssr/List';
import {XIcon} from '@phosphor-icons/react/dist/ssr/X';
import {CaretDownIcon} from '@phosphor-icons/react/dist/ssr/CaretDown';
import {BrandLogo} from './brand-logo';
import {JeweliThemeToggle} from '../jeweli/jeweli-appearance';
import {traveliEditorialGroups,type TraveliEditorialGroup} from './traveli-editorial-groups';
const links=[['مقاصد سفر','/fa/destinations'],['تور و رویداد','/fa/tours'],['گالری','/fa/gallery'],['اقامتگاه‌ها','/fa/stays'],['تجهیزات سفر','/fa/travel-shop'],['سوغات','/fa/souvenirs']] as const;
export function JeweliHeader(){
 const pathname=usePathname()??'/fa/jeweli',root=useRef<HTMLElement>(null),toggle=useRef<HTMLButtonElement>(null),[openPath,setOpenPath]=useState<string|null>(null),open=openPath===pathname;
 const [disclosure,setDisclosure]=useState<{key:TraveliEditorialGroup;path:string}|null>(null);
 const group=disclosure?.path===pathname?disclosure.key:null;
 const groupButtons=useRef<Partial<Record<TraveliEditorialGroup,HTMLButtonElement|null>>>({});
 const close=()=>{setOpenPath(null);setDisclosure(null);};
 useEffect(()=>{const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node)){setOpenPath(null);setDisclosure(null);}};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
 const renderGroup=(key:TraveliEditorialGroup)=><div className="jeweli-nav-group"><button ref={node=>{groupButtons.current[key]=node;}} type="button" className="jeweli-nav-trigger" aria-expanded={group===key} aria-controls={`jeweli-nav-${key}`} onClick={()=>setDisclosure(group===key?null:{key,path:pathname})}>{traveliEditorialGroups[key].label}<CaretDownIcon size={13} aria-hidden="true"/></button><div id={`jeweli-nav-${key}`} className="jeweli-nav-panel" hidden={group!==key}><p>{traveliEditorialGroups[key].label}</p><ul>{traveliEditorialGroups[key].links.map(([label,href,description])=><li key={href}><Link href={href} onClick={close}><strong>{label}</strong><span>{description}</span></Link></li>)}</ul></div></div>;
 return <header ref={root} className="jeweli-boutique-header" data-menu-open={open} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))close();}} onKeyDown={e=>{if(e.key!=='Escape')return;if(group){setDisclosure(null);groupButtons.current[group]?.focus();}else if(open){close();toggle.current?.focus();}}}>
  <div className="store-container jeweli-boutique-mainbar"><div className="jeweli-boutique-brand"><Link href="/fa" aria-label="بازگشت به تراولی" onClick={close}><BrandLogo/></Link><Link className="jeweli-boutique-wordmark" href="/fa/jeweli" aria-label="جوولی؛ صفحهٔ اصلی فروشگاه" onClick={close}><Image className="jeweli-logo-mark" src="/images/jeweli/jeweli-mark-v1.png" alt="" width={409} height={452} sizes="(max-width: 767px) 28px, 37px"/><div className="jeweli-wordmark-copy"><span lang="en" dir="ltr">JEWELI</span><small>زیورهایی برای روایتِ تو</small></div></Link></div>
   <nav id="jeweli-site-links" className="jeweli-boutique-site-links" aria-label="صفحات مهم تراولی">{renderGroup('traveli')}{links.map(([name,href])=><Link key={href} href={href} onClick={close} aria-current={pathname===href?'page':undefined}>{name}</Link>)}{renderGroup('discover')}<Link href="/fa/contact" onClick={close}>ارتباط</Link></nav>
   <nav className="jeweli-boutique-tools" aria-label="خدمات جوولی"><JeweliThemeToggle/><Link href="/fa/search?type=jeweli" aria-label="جست‌وجوی زیورآلات" title="جست‌وجو" onClick={close}><MagnifyingGlassIcon size={21} aria-hidden="true"/></Link><Link href="/fa/account" aria-label="حساب من" title="حساب من" onClick={close}><UserIcon size={21} aria-hidden="true"/></Link><Link href="/fa/cart" aria-label="سبد خرید" title="سبد خرید" onClick={close}><ShoppingCartIcon size={21} aria-hidden="true"/></Link>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Preserve full document navigation to the existing English boundary. */}
    <a href="/en/coming-soon" lang="en" dir="ltr" aria-label="English — coming soon">EN</a>
   </nav><button type="button" ref={toggle} className="jeweli-boutique-toggle" aria-expanded={open} aria-controls="jeweli-site-links" aria-label={open?'بستن منوی جوولی':'باز کردن منوی جوولی'} onClick={()=>{setOpenPath(open?null:pathname);setDisclosure(null);}}>{open?<XIcon size={23} aria-hidden="true"/>:<ListIcon size={23} aria-hidden="true"/>}<span className="sr-only">منو</span></button>
  </div>
 </header>;
}
