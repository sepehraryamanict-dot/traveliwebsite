import Link from 'next/link';
const sections = [
  { title: 'کشف تراولی', links: [['روایت‌ها', '/fa/journeys'], ['تجربه‌ها', '/fa/experiences'], ['گالری سفر', '/fa/gallery'], ['اخبار سفر', '/fa/news'], ['پیشنهاد سفر', '/fa/tours']] },
  { title: 'فروشگاه‌ها', links: [['جوولی', '/fa/jeweli'], ['تجهیزات سفر', '/fa/travel-shop'], ['سوغات', '/fa/souvenirs']] },
  { title: 'درباره و پشتیبانی', links: [['درباره الی', '/fa/about-eli'], ['ارتباط', '/fa/contact'], ['حریم خصوصی حساب', '/fa/account/privacy'], ['ورود', '/fa/login'], ['ساخت حساب', '/fa/register']] },
];
export function PublicFooter() {
  // eslint-disable-next-line @next/next/no-html-link-for-pages -- Keep English locale switching as document navigation.
  return <footer className="public-footer"><div className="home-container public-footer-grid"><div className="public-footer-brand"><Link href="/fa" className="public-wordmark">TRAVELI<span aria-hidden="true" className="brand-dot" /></Link><p>روایت‌های سفر، تصویرها و کشف.</p><p>جهان را ببینید؛ داستان خودتان را بسازید.</p><Link className="public-footer-membership" href="/fa/plans">همراهی با تراولی</Link></div><nav aria-label="پیوندهای تراولی" className="public-footer-links">{sections.map(section => <div key={section.title}><h2>{section.title}</h2><ul>{section.links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></div>)}</nav></div><div className="home-container public-footer-bottom"><span>TRAVELI — سفر، تجربه، روایت</span><a href="/en/coming-soon" lang="en" dir="ltr">English</a></div></footer>;
}
