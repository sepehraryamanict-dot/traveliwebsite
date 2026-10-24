import { notFound } from 'next/navigation';
import { PublicNavigation } from '../../components/navigation/public-navigation';
import { PublicFooter } from '../../components/navigation/public-footer';
import {readSitePage} from '../../modules/content/infrastructure/site-pages';
import {parseContactPage} from '../../modules/content/domain/contact-links';
import {readDestinationMenu} from '../../modules/destinations/infrastructure/published';
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'fa') notFound();
  const {page}=await readSitePage('contact');
  const destinationMenu=await readDestinationMenu().catch(()=>[]);
  return <><a className="sr-only focus:not-sr-only" href="#main">رفتن به محتوای اصلی</a><PublicNavigation contactLinks={parseContactPage(page?.body??'').links} destinationMenu={destinationMenu}/>{children}<PublicFooter /></>;
}
