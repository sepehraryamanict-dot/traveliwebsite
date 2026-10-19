'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
const links = [['گالری', '/fa/gallery'], ['جوولی', '/fa/jeweli'], ['سوغات', '/fa/souvenirs'], ['تجهیزات سفر', '/fa/travel-shop'], ['اخبار سفر', '/fa/news'], ['پیشنهاد سفر', '/fa/tours'], ['جست‌وجو', '/fa/search'], ['عضویت', '/fa/plans'], ['حساب من', '/fa/account'], ['حریم خصوصی حساب', '/fa/account/privacy'], ['ورود', '/fa/login'], ['روایت‌ها', '/fa/journeys'], ['تجربه‌ها', '/fa/experiences'], ['سبد خرید','/fa/cart']] as const;
export function PublicNavigation() {
  const pathname = usePathname();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const open = menuPath === pathname;
  return <header className="border-b border-line bg-white"><nav aria-label="ناوبری اصلی" className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-6 py-4 lg:gap-5" onKeyDown={event => { if (event.key === 'Escape' && open) { setMenuPath(null); toggle.current?.focus(); } }}>
    <Link href="/fa" className="me-auto flex items-center gap-2 text-2xl font-bold tracking-widest" aria-label="TRAVELI خانه"><span aria-hidden="true" className="h-3 w-3 rounded-full bg-primary" />TRAVELI</Link>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Locale boundary needs document navigation; cold regression verifies unique noindex metadata. */}
    <a href="/en/coming-soon" lang="en" dir="ltr" className="rounded-lg px-3 py-2 text-sm lg:order-last">English</a>
    <button ref={toggle} type="button" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line lg:hidden" aria-label={open ? 'بستن منو' : 'باز کردن منو'} aria-expanded={open} aria-controls="public-navigation-links" onClick={() => setMenuPath(open ? null : pathname)}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">{open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}</svg></button>
    <div id="public-navigation-links" className={`${open ? 'flex' : 'hidden'} order-last w-full flex-col gap-1 border-t border-line pt-3 lg:order-none lg:flex lg:w-auto lg:min-w-0 lg:flex-1 lg:flex-wrap lg:flex-row lg:gap-1 lg:border-0 lg:pt-0`}>{links.map(([label, href]) => {
      const active = pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? 'page' : undefined} onClick={() => setMenuPath(null)} className={`rounded-xl px-3 py-3 text-sm hover:bg-primary-soft ${active ? 'bg-primary-soft font-bold' : ''}`}>{label}</Link>;
    })}</div>
  </nav></header>;
}
