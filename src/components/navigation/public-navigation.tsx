import Link from 'next/link';
export function PublicNavigation() {
  return <header className="border-b border-emerald-900/10"><nav aria-label="ناوبری اصلی" className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-6 py-5">
    <Link href="/fa" className="me-auto text-2xl font-bold tracking-widest" aria-label="TRAVELI خانه">TRAVELI</Link>
    <Link href="/fa/gallery">گالری</Link><Link href="/fa/news">اخبار سفر</Link><Link href="/fa/tours">پیشنهاد سفر</Link><Link href="/fa/plans">عضویت</Link>
    <Link href="/fa/account/privacy">حریم خصوصی حساب</Link><Link href="/fa/login">ورود</Link><Link href="/en/coming-soon" lang="en" dir="ltr">English</Link>
  </nav></header>;
}
