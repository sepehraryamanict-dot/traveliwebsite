'use client';
import Link from 'next/link';
import { BrandLogo } from './brand-logo';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { UserIcon } from '@phosphor-icons/react/dist/ssr/User';
import { ShoppingCartIcon } from '@phosphor-icons/react/dist/ssr/ShoppingCart';
import { CaretDownIcon } from '@phosphor-icons/react/dist/ssr/CaretDown';
import { ListIcon } from '@phosphor-icons/react/dist/ssr/List';
import { XIcon } from '@phosphor-icons/react/dist/ssr/X';
const groups = {
  traveli: { label: 'کشف تراولی', links: [['درباره تراولی', '/fa/about', 'آشنایی با جهان تراولی'], ['درباره الی', '/fa/about-eli', 'داستان و نگاه الی'], ['ارتباط', '/fa/contact', 'راه‌های ارتباط با ما']] },
  discover: { label: 'کشف سفر', links: [['روایت‌ها', '/fa/journeys', 'داستان‌ها و مسیرهای سفر'], ['تجربه‌ها', '/fa/experiences', 'نگاه‌هایی از دل سفر'], ['اخبار سفر', '/fa/news', 'تازه‌های دنیای سفر']] },
  tours: {label:'تور و رویداد',links:[['همه برنامه‌ها','/fa/tours','زمان‌بندی و شرایط همراهی'],['تورهای طبیعت‌گردی','/fa/tours?category=nature','هم‌مسیر با طبیعت'],['تورهای داخلی','/fa/tours?category=domestic','کشف مسیرهای ایران'],['تورهای خارجی','/fa/tours?category=international','تجربه‌هایی فراتر از مرزها'],['فستیوال و ایونتز','/fa/tours?category=festival-event','گردهمایی‌ها و رویدادها']]},
  shops: { label: 'فروشگاه‌ها', links: [['جوولی', '/fa/jeweli', 'جزئیاتی برای همراهی با سفر'], ['تجهیزات سفر', '/fa/travel-shop', 'انتخابی برای مسیر پیش رو'], ['سوغات', '/fa/souvenirs', 'روایت ماندگار مقصد']] },
  stays: { label: 'اقامتگاه‌ها', links: [['همه اقامتگاه‌ها', '/fa/stays', 'شناخت اقامتگاه و شرایط اقامت'], ['هتل', '/fa/stays?type=HOTEL', 'اقامت در هتل‌ها'], ['بوتیک‌هتل', '/fa/stays?type=BOUTIQUE_HOTEL', 'فضاهایی با شخصیت مستقل'], ['بوم‌گردی', '/fa/stays?type=ECO_LODGE', 'آشنایی با اقامتگاه‌های بومی'], ['ویلا', '/fa/stays?type=VILLA', 'فضاهای مستقل برای اقامت'], ['کمپ', '/fa/stays?type=CAMP', 'اقامت در دل مسیر و طبیعت']] },
} as const;
type Group = keyof typeof groups;
export function PublicNavigation() {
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
  const secondaryLinks = (className?: string) => <><Link href="/fa/gallery" className={`${className ?? ''} ${active('/fa/gallery') ? 'is-active' : ''}`} aria-current={active('/fa/gallery') ? 'page' : undefined} onClick={close}>گالری</Link><Link href="/fa/plans" className={`${className ?? ''} ${active('/fa/plans') ? 'is-active' : ''}`} aria-current={active('/fa/plans') ? 'page' : undefined} onClick={close}>عضویت</Link></>;
  const renderGroup = (key: Group) => <div className="public-nav-group" key={key}>
    <button ref={node => { groupButtons.current[key] = node; }} type="button" aria-expanded={group === key} aria-controls={`nav-${key}`} className={((key === 'discover' && pathname === '/fa') || groups[key].links.some(([, href]) => active(href))) ? 'is-active' : ''} onClick={() => setDisclosure(group === key ? null : { group: key, path: pathname })}>{groups[key].label}<CaretDownIcon size={14} aria-hidden="true" /></button>
    <div id={`nav-${key}`} className="public-nav-panel" hidden={group !== key}><p>{key === 'shops' ? 'سه فروشگاه، سه جهان مستقل' : key === 'traveli' ? 'با تراولی آشنا شوید' : key === 'stays' ? 'جایی برای ماندن؛ فرصتی برای کشف' : 'مسیر خودت را پیدا کن'}</p><ul>{groups[key].links.map(([label, href, description]) => <li key={href}><Link href={href} aria-current={!href.includes('?') && active(href) ? 'page' : undefined} onClick={close}><strong>{label}</strong><span>{description}</span></Link></li>)}</ul></div>
  </div>;
  return <header ref={header} className={`public-header ${pathname === '/fa' ? 'public-header--home' : ''}`} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) close(); }} onKeyDown={event => { if (event.key !== 'Escape') return; if (group) { setDisclosure(null); groupButtons.current[group]?.focus(); } else if (open) { setMenuPath(null); toggle.current?.focus(); } }}>
    <nav aria-label="ناوبری اصلی" className="public-nav-row">
      <Link href="/fa" className="public-wordmark" aria-label="TRAVELI خانه" onClick={close}><BrandLogo />{pathname === '/fa' && <span className="home-brand-tagline" lang="en" dir="ltr">ART OF TRAVEL AND ADVENTURE</span>}</Link>
      <div id="public-navigation-links" className={`public-primary-nav ${open ? 'is-open' : ''}`}>
        {renderGroup('traveli')}{renderGroup('discover')}{renderGroup('shops')}{renderGroup('tours')}{renderGroup('stays')}{secondaryLinks(pathname === '/fa' ? 'public-home-mobile-link' : undefined)}
      </div>
      <div className={pathname === '/fa' ? 'public-home-left' : 'public-service-wrap'}>
      {pathname === '/fa' && <div className="public-home-secondary">{secondaryLinks()}</div>}
      <div className="public-utilities"><Link href="/fa/search" aria-label="جست‌وجو" title="جست‌وجو" onClick={close}><MagnifyingGlassIcon size={23} weight="regular" aria-hidden="true" /></Link><Link href="/fa/account" aria-label="حساب من" title="حساب من" onClick={close}><UserIcon size={23} aria-hidden="true" /></Link><Link href="/fa/cart" aria-label="سبد خرید" title="سبد خرید" onClick={close}><ShoppingCartIcon size={23} aria-hidden="true" /></Link>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Locale switch needs document navigation. */}
      <a href="/en/coming-soon" lang="en" dir="ltr" className="public-language">English</a></div></div>
      <button ref={toggle} type="button" className="public-menu-toggle" aria-label={open ? 'بستن منو' : 'باز کردن منو'} aria-expanded={open} aria-controls="public-navigation-links" onClick={() => { setMenuPath(open ? null : pathname); setDisclosure(null); }}>{open ? <XIcon size={23} aria-hidden="true" /> : <ListIcon size={23} aria-hidden="true" />}</button>
    </nav>
  </header>;
}
