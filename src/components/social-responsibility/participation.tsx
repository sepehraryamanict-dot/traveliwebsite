'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from '../../app/fa/social-responsibility/page.module.css';

const roles = ['عضو باشگاه', 'داوطلب برنامه‌ها', 'حامی یک برنامه', 'صاحب کسب‌وکار محلی'];
const interests = ['پاکسازی طبیعت', 'درختکاری و مراقبت', 'همراهی آموزشی', 'رونق کسب‌وکار محلی', 'همراهی در چند حوزه'];

export function Participation({ emailHref, initialRole = roles[0] }: { emailHref: string | null; initialRole?: string }) {
  const [role, setRole] = useState(initialRole);
  const [interest, setInterest] = useState(interests[0]);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const subject = `همراهی با تراولی — ${role}`;
  const body = [`نوع همراهی: ${role}`, `حوزه علاقه‌مندی: ${interest}`, name.trim() && `نام: ${name.trim()}`, city.trim() && `شهر: ${city.trim()}`, message.trim() && `توضیح: ${message.trim()}`].filter(Boolean).join('\n');
  const draftHref = emailHref ? `${emailHref}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null;

  return <div className={styles.joinForm}>
    <div className={styles.formFields}>
      <label>چطور همراه می‌شوی؟<select value={role} onChange={event => setRole(event.target.value)}>{roles.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>کدام حوزه را دوست داری؟<select value={interest} onChange={event => setInterest(event.target.value)}>{interests.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>نام <span>اختیاری</span><input autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={100} /></label>
      <label>شهر <span>اختیاری</span><input autoComplete="address-level2" value={city} onChange={event => setCity(event.target.value)} maxLength={100} /></label>
    </div>
    <label className={styles.messageLabel}>از علاقه‌مندی یا پیشنهادت بگو <span>اختیاری</span><textarea rows={4} maxLength={2000} value={message} onChange={event => setMessage(event.target.value)} /></label>
    <div className={styles.actions}>
      {draftHref ? <a href={draftHref} className={styles.primary}>نوشتن درخواست در ایمیل <span aria-hidden="true">←</span></a> : <Link href="/fa/contact" className={styles.primary}>انتخاب راه ارتباط با تراولی <span aria-hidden="true">←</span></Link>}
      <Link href="/fa/contact" className={styles.textLink}>همه راه‌های ارتباط</Link>
    </div>
    <p className={styles.formNote}>{draftHref ? 'با انتخاب دکمه، متن درخواست در برنامه ایمیل شما آماده می‌شود؛ ارسال نهایی را خودتان انجام می‌دهید. اطلاعات این بخش در سایت ذخیره نمی‌شود.' : 'برای مطرح‌کردن علاقه‌مندی یا پیشنهاد خود، از راه‌های رسمی صفحه ارتباط استفاده کنید. اطلاعات این بخش در سایت ذخیره نمی‌شود.'}</p>
  </div>;
}
