import { HomeLanguageToggle } from '../../../components/home/home-language-toggle';
import { BrandLogo } from '../../../components/navigation/brand-logo';
import { pageMetadata } from '../../../modules/seo/metadata';
export const metadata = pageMetadata('/en/coming-soon', 'Coming soon');
export default function ComingSoon() {
  return <main lang="en" dir="ltr" className="mx-auto max-w-3xl px-6 py-24"><BrandLogo /><h1 className="mt-10 text-5xl font-bold">Coming soon</h1><p className="mt-6 text-lg">Our English experience is under construction.</p><div className="mt-10"><HomeLanguageToggle locale="en" /></div></main>;
}
