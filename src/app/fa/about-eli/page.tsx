import { SitePage, sitePageMetadata } from '../../../components/content/site-page';
export const dynamic = 'force-dynamic';
export async function generateMetadata() { return sitePageMetadata('about-eli'); }
export default function AboutEli() { return <SitePage slug="about-eli" />; }
