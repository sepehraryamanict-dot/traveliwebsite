import Link from 'next/link';
import { BrandLogo } from './brand-logo';
const sections = [
  { title: 'کشف تراولی', links: [['روایت‌ها', '/fa/journeys'], ['تجربه‌ها', '/fa/experiences'], ['گالری سفر', '/fa/gallery'], ['اقامتگاه‌ها', '/fa/stays'], ['اخبار سفر', '/fa/news'], ['تور و رویداد', '/fa/tours']] },
  { title: 'فروشگاه‌ها', links: [['جوولی', '/fa/jeweli'], ['تجهیزات سفر', '/fa/travel-shop'], ['سوغات', '/fa/souvenirs'], ['راهنمای انتخاب', '/fa/choosing-guide'], ['مقایسه محصولات', '/fa/compare']] },
  { title: 'درباره و پشتیبانی', links: [['درباره تراولی', '/fa/about'], ['درباره الی', '/fa/about-eli'], ['مسئولیت اجتماعی', '/fa/social-responsibility'], ['ارتباط', '/fa/contact'], ['حریم خصوصی حساب', '/fa/account/privacy'], ['ورود', '/fa/login'], ['ساخت حساب', '/fa/register']] },
];
export function PublicFooter({ dark = false }: { dark?: boolean } = {}) {
  // eslint-disable-next-line @next/next/no-html-link-for-pages -- Keep English locale switching as document navigation.
  return <footer className="public-footer" data-footer-theme={dark ? 'dark' : 'light'}><div className="home-container public-footer-grid"><div className="public-footer-brand"><Link href="/fa" className="public-wordmark"><BrandLogo /></Link><p>روایت‌های سفر، تصویرها و کشف.</p><p>جهان را ببینید؛ داستان خودتان را بسازید.</p><Link className="public-footer-membership" href="/fa/plans">همراهی با تراولی</Link></div><nav aria-label="پیوندهای تراولی" className="public-footer-links">{sections.map(section => <div key={section.title}><h2>{section.title}</h2><ul>{section.links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></div>)}</nav></div><div className="home-container public-footer-bottom"><span>TRAVELI — سفر، تجربه، روایت</span><a href="/en/coming-soon" lang="en" dir="ltr">English</a></div></footer>;
}
