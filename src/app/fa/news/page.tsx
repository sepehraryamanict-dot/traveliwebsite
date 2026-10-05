import { ContentList } from '../../../components/content/content-list';
import { pageMetadata } from '../../../modules/seo/metadata';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('/fa/news', 'اخبار سفر');
export default function News() { return <ContentList kind="news" title="اخبار سفر" />; }
