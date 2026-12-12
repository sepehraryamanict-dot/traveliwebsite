import Link from 'next/link';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';

const contactActions = [
 {href: '/fa/contact', label: 'گفت‌وگو با تراولی', tone: 'turquoise'},
 {href: '/fa/partners/apply', label: 'درخواست همکاری', tone: 'pink'},
 {href: '/fa/contact#purchase-support', label: 'پشتیبانی خرید', tone: 'mint'},
] as const;

export function HomeContact(){
 return <section id="home-contact" className="home-contact" aria-labelledby="home-contact-title">
  <div className="home-container"><div className="home-contact-panel">
   <div className="home-contact-copy">
    <p className="home-eyebrow">ارتباط با ما</p>
    <h2 id="home-contact-title">روایت بعدی، با یک گفت‌وگو شروع می‌شود.</h2>
    <p className="home-contact-description">برای پرسش درباره سفر، پیگیری خرید یا شروع یک همکاری تازه، با تراولی در ارتباط باشید.</p>
   </div>
   <div className="home-contact-actions">
    {contactActions.map(({href, label, tone}) => (
     <Link key={href} href={href} className={`home-contact-action home-contact-action--${tone}`}>
      <span>{label}</span>
      <ArrowLeftIcon size={21} aria-hidden="true"/>
     </Link>
    ))}
   </div>
  </div></div>
 </section>;
}
