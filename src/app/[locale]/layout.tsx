import { notFound } from 'next/navigation';
import { PublicNavigation } from '../../components/navigation/public-navigation';
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  return <><a className="sr-only focus:not-sr-only" href="#main">رفتن به محتوای اصلی</a><PublicNavigation />{children}<footer className="mx-auto max-w-6xl border-t border-emerald-900/10 px-6 py-8 text-sm">TRAVELI · سفر، تجربه و روایت</footer></>;
}
