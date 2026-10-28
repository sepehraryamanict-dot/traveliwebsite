import { SiteFrame } from '../../components/navigation/site-frame';
import {readSitePage} from '../../modules/content/infrastructure/site-pages';
import {parseContactPage} from '../../modules/content/domain/contact-links';
import {readDestinationMenu} from '../../modules/destinations/infrastructure/published';
// The shared navigation consumes the published Contact page, never its draft.
export const dynamic='force-dynamic';
export default async function PersianLayout({ children }: { children: React.ReactNode }) {
 const {page}=await readSitePage('contact');
 const destinationMenu=await readDestinationMenu().catch(()=>[]);
 return <SiteFrame contactLinks={parseContactPage(page?.body??'').links} destinationMenu={destinationMenu}>{children}</SiteFrame>;
}
