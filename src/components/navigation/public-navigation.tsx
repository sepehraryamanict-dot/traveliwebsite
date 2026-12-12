'use client';
import Link from 'next/link';
import { BrandLogo } from './brand-logo';
import { useHomeDark } from '../home/home-theme';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { ShoppingCartIcon } from '@phosphor-icons/react/dist/ssr/ShoppingCart';
import { CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { GlobeHemisphereWestIcon } from '@phosphor-icons/react/dist/ssr/GlobeHemisphereWest';
import { ListIcon } from '@phosphor-icons/react/dist/ssr/List';
import { XIcon } from '@phosphor-icons/react/dist/ssr/X';
import {initialContactLinks,contactLinkFields,type ContactLinks} from '../../modules/content/domain/contact-links';
import type {DestinationMenuItem} from '../../modules/destinations/infrastructure/published';
import {traveliEditorialGroups} from './traveli-editorial-groups';
const navGroups = {
  ...traveliEditorialGroups,
  tours: {label:'تور و رویداد',links:[['همه برنامه‌ها','/fa/tours','زمان‌بندی و شرایط همراهی'],['تورهای طبیعت‌گردی','/fa/tours?category=nature','هم‌مسیر با طبیعت'],['تورهای داخلی','/fa/tours?category=domestic','کشف مسیرهای ایران'],['تورهای خارجی','/fa/tours?category=international','تجربه‌هایی فراتر از مرزها'],['فستیوال و ایونتز','/fa/tours?category=festival-event','گردهمایی‌ها و رویدادها']]},
  shops: { label: 'فروشگاه‌ها', links: [['جوولی', '/fa/jeweli', 'جزئیاتی برای همراهی با سفر'], ['تجهیزات سفر', '/fa/travel-shop', 'انتخابی برای مسیر پیش رو'], ['سوغات', '/fa/souvenirs', 'روایت ماندگار مقصد']] },
  stays: { label: 'اقامتگاه‌ها', links: [['همه اقامتگاه‌ها', '/fa/stays', 'شناخت اقامتگاه و شرایط اقامت'], ['هتل', '/fa/stays?type=HOTEL', 'اقامت در هتل‌ها'], ['بوتیک‌هتل', '/fa/stays?type=BOUTIQUE_HOTEL', 'فضاهایی با شخصیت مستقل'], ['بوم‌گردی', '/fa/stays?type=ECO_LODGE', 'آشنایی با اقامتگاه‌های بومی'], ['ویلا', '/fa/stays?type=VILLA', 'فضاهای مستقل برای اقامت'], ['کمپ', '/fa/stays?type=CAMP', 'اقامت در دل مسیر و طبیعت']] },
  gallery: {label:'گالری',links:[['همه تصاویر','/fa/gallery','همه روایت‌های تصویری'],['عکس‌های عمومی','/fa/gallery?access=public#gallery-catalog','تصاویر با دسترسی عمومی'],['عکس‌های VIP','/fa/gallery?access=vip#gallery-catalog','با دسترسی عضویت VIP'],['عکس‌های اختصاصی','/fa/gallery?access=exclusive#gallery-catalog','با دسترسی عضویت اختصاصی']]},
} as const;
type Group = keyof typeof navGroups|'destinations'|'destinations-desktop'|'destinations-mobile'|'destinations-internal'|'contact-desktop'|'contact-mobile'|'gallery-desktop'|'gallery-mobile'|'gallery-internal';
export function PublicNavigation({contactLinks=initialContactLinks,destinationMenu=[]}:{contactLinks?:Readonly<ContactLinks>;destinationMenu?:DestinationMenuItem[]}) {
  const homeDark = useHomeDark();
  const groups={...navGroups,destinations:{label:'مقاصد سفر',links:[...destinationMenu.slice(0,5).map(item=>[item.title,item.href,'کشف مقصد و محتوای مرتبط']),['همه مقاصد','/fa/destinations','ایران و جهان'],['کشف روی نقشه','/fa/destinations?view=map','نقشه تعاملی مقاصد'],['جست‌وجوی شهر و استان','/fa/destinations#destination-search','انتخاب شهر و منطقه'],['مناسب این فصل','/fa/destinations?season=now','بر اساس اطلاعات مستند مقصد']]}};
  const pathname = usePathname() ?? '/fa';
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [disclosure, setDisclosure] = useState<{ group: Group; path: string } | null>(null);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const groupButtons = useRef<Partial<Record<Group, HTMLButtonElement | null>>>({});
  const open = menuPath === pathname;
  const group = disclosure?.path === pathname ? disclosure.group : null;
  const close = () => { setMenuPath(null); setDisclosure(null); };
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!header.current?.contains(event.target as Node)) { setDisclosure(null); setMenuPath(null); } };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const active = (href: string) => pathname === href.split('?')[0] || pathname.startsWith(href.split('?')[0] + '/');
  const secondaryLinks = (variant:'desktop'|'mobile'|'internal') => {
    const className=variant==='mobile'?'public-home-mobile-link':'';
    return <>{renderGroup('destinations',`destinations-${variant}`,className)}{renderGroup('gallery',`gallery-${variant}`,className)}{variant!=='internal'&&renderContact(`contact-${variant}`,className)}<Link href="/fa/plans" className={`${className} ${active('/fa/plans')?'is-active':''}`} aria-current={active('/fa/plans')?'page':undefined} onClick={close}>عضویت</Link></>;
  };
  const renderContact = (key:'contact-desktop'|'contact-mobile',className='') => <div className={`public-nav-group public-contact-group ${className}`}>
    <button ref={node=>{groupButtons.current[key]=node;}} type="button" aria-expanded={group===key} aria-controls={`nav-${key}`} onClick={()=>setDisclosure(group===key?null:{group:key,path:pathname})}>ارتباط<CaretDownIcon size={14} aria-hidden="true"/></button>
    <div id={`nav-${key}`} className="public-nav-panel" hidden={group!==key}><p>همراه تراولی بمانید</p><ul>{contactLinkFields.map(([field,label])=><li key={field}>{contactLinks[field]?<a href={contactLinks[field]!} onClick={close} {...(contactLinks[field]!.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}><strong>{label}</strong>{field==='phone'&&<span dir="ltr">{contactLinks.phone!.replace('tel:','')}</span>}</a>:<button type="button" disabled className="public-contact-unavailable" aria-disabled="true">{label}<small>به‌زودی</small></button>}</li>)}</ul><Link href="/fa/contact" className="public-contact-page" onClick={close}>همه راه‌های ارتباط</Link></div>
  </div>;
  const renderGroup = (key: keyof typeof groups,instance:Group=key,className='') => <div className={`public-nav-group${key==='gallery'?' public-gallery-group':key==='destinations'?' public-destinations-group':''}${className?' '+className:''}`} key={instance}>
    {key==='destinations'&&<Link href="/fa/destinations" className="public-destinations-link" aria-current={active('/fa/destinations')?'page':undefined} onClick={close}>مقاصد سفر</Link>}
    <button ref={node => { groupButtons.current[instance] = node; }} type="button" aria-label={key==='destinations'?'نمایش زیرمنوی مقاصد سفر':undefined} aria-expanded={group === instance} aria-controls={`nav-${instance}`} className={((key === 'discover' && pathname === '/fa') || groups[key].links.some(([, href]) => active(href))) ? 'is-active' : ''} onClick={() => setDisclosure(group === instance ? null : { group: instance, path: pathname })}>{key!=='destinations'&&groups[key].label}<CaretDownIcon size={14} aria-hidden="true" /></button>
    <div id={`nav-${instance}`} className="public-nav-panel" hidden={group !== instance}><p>{key === 'shops' ? 'سه فروشگاه، سه جهان مستقل' : key === 'traveli' ? 'با تراولی آشنا شوید' : key === 'stays' ? 'جایی برای ماندن؛ فرصتی برای کشف' : key==='gallery'?'جهان را از قاب تراولی ببینید':'مسیر خودت را پیدا کن'}</p><ul>{groups[key].links.map(([label, href, description]) => <li key={href}><Link href={href} aria-current={key!=='gallery'&&!href.includes('?') && active(href) ? 'page' : undefined} onClick={close}><strong>{label}</strong><span>{description}</span></Link></li>)}</ul></div>
  </div>;
  const utilities = <nav aria-label="خدمات کاربری" className="public-utilities">
    <Link href="/fa/search" aria-label="جست‌وجو" title="جست‌وجو" onClick={close}><MagnifyingGlassIcon size={23} weight="regular" aria-hidden="true" /></Link>
    <Link href="/fa/account" className="public-account-control" aria-label="حساب من" title="حساب من" onClick={close}><UserIcon size={23} aria-hidden="true" /></Link>
    <Link href="/fa/cart" aria-label="سبد خرید" title="سبد خرید" onClick={close}><ShoppingCartIcon size={23} aria-hidden="true" /></Link>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Locale switch needs document navigation. */}
    {pathname !== '/fa' && <a href="/en/coming-soon" lang="en" dir="ltr" className="public-language">{pathname === '/fa/gallery' && <GlobeHemisphereWestIcon size={20} aria-hidden="true" />}English</a>}
  </nav>;
  return <header ref={header} className={`public-header ${pathname === '/fa' ? 'public-header--home' : pathname === '/fa/gallery' ? 'public-header--gallery' : ''}`} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) close(); }} onKeyDown={event => { if (event.key !== 'Escape') return; if (group) { setDisclosure(null); groupButtons.current[group]?.focus(); } else if (open) { setMenuPath(null); toggle.current?.focus(); } }}>
    <nav aria-label="ناوبری اصلی" className="public-nav-row">
      <Link href="/fa" className="public-wordmark" aria-label="TRAVELI خانه" onClick={close}>{pathname === '/fa'&&<svg className="home-brand-crest" viewBox="0 0 280 76" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false"><path fill="white" d="M0 0H280C267 0 264 10 260 23L248 57Q242 76 224 76H56Q38 76 32 57L20 23C16 10 13 0 0 0Z"/></svg>}<BrandLogo dark={pathname === '/fa' && homeDark} />{pathname === '/fa' && <span className="home-brand-tagline" lang="en" dir="ltr">ART OF TRAVEL AND ADVENTURE</span>}</Link>
      <div id="public-navigation-links" className={`public-primary-nav ${open ? 'is-open' : ''}`}>
        {renderGroup('traveli')}{renderGroup('discover')}{renderGroup('shops')}{renderGroup('tours')}{renderGroup('stays')}{secondaryLinks(pathname === '/fa' ? 'mobile' : 'internal')}
      </div>
      {pathname === '/fa' ? <div className="public-home-left"><div className="public-home-secondary">{secondaryLinks('desktop')}</div>{utilities}</div> : utilities}
      <button ref={toggle} type="button" className="public-menu-toggle" aria-label={open ? 'بستن منو' : 'باز کردن منو'} aria-expanded={open} aria-controls="public-navigation-links" onClick={() => { setMenuPath(open ? null : pathname); setDisclosure(null); }}>{open ? <XIcon size={23} aria-hidden="true" /> : <ListIcon size={23} aria-hidden="true" />}</button>
    </nav>
  </header>;
}
