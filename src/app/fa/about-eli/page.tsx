import { EliStory } from '../../../components/content/eli-story';
import { readSitePage } from '../../../modules/content/infrastructure/site-pages';
import { parseEliPage } from '../../../modules/content/domain/eli-page';
import { pageMetadata } from '../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
export async function generateMetadata() {
 const {page}=await readSitePage('about-eli');const parsed=parseEliPage(page?.body);
 return {...pageMetadata('/fa/about-eli',page?.title||'درباره الی',{filtered:!page||!parsed.valid}),description:parsed.copy.hero.intro.slice(0,160)};
}
export default async function AboutEli() {
 const {page,unavailable}=await readSitePage('about-eli');const parsed=parseEliPage(page?.body);
 return <EliStory copy={parsed.copy} unavailable={unavailable||!parsed.valid}/>;
}
