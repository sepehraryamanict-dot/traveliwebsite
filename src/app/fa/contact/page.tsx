import { SitePage, sitePageMetadata } from '../../../components/content/site-page';
export const dynamic = 'force-dynamic';
export async function generateMetadata() { return sitePageMetadata('contact'); }
export default function Contact() { return <SitePage slug="contact" />; }
