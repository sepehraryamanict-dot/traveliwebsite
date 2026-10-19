import { notFound } from 'next/navigation';
import { PublicNavigation } from '../../components/navigation/public-navigation';
import { PublicFooter } from '../../components/navigation/public-footer';
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  return <><a className="sr-only focus:not-sr-only" href="#main">رفتن به محتوای اصلی</a><PublicNavigation />{children}<PublicFooter /></>;
}
